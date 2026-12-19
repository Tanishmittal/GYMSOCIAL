import { MessageService } from '../message.service';
import { StorageService } from '../storage.service';
import { supabase } from '../client';

jest.mock('../storage.service', () => ({ StorageService: { uploadImage: jest.fn() } }));
jest.mock('../client', () => ({ supabase: { from: jest.fn(), rpc: jest.fn() } }));

const upload = jest.mocked(StorageService.uploadImage);
const from = jest.mocked(supabase.from);
beforeEach(() => jest.resetAllMocks());

test('failed upload stops before the message insert', async () => {
    upload.mockResolvedValue({ error: new Error('offline') });
    const result = await MessageService.sendChat('me', 'you', '', 'file:///test.jpg');
    expect(result.error).toBeTruthy();
    expect(from).not.toHaveBeenCalled();
});

test('an image message stores only its private object key', async () => {
    const insert = jest.fn().mockReturnThis();
    const row = { id: 'saved', content: '[image]' };
    from.mockReturnValue({ insert, select: jest.fn().mockReturnThis(),
        single: async () => ({ data: row, error: null }) } as any);
    upload.mockResolvedValue({ data: 'me/you/1.jpg', error: null });
    const result = await MessageService.sendChat('me', 'you', '', 'file:///test.jpg');
    expect(upload).toHaveBeenCalledWith('chat-media', 'me/you', 'file:///test.jpg');
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
        media_url: 'chat-media/me/you/1.jpg', content: '[image]',
    }));
    expect(result.data?.id).toBe('saved');
});

test('failed inserts return no confirmed message', async () => {
    from.mockReturnValue({ insert: jest.fn().mockReturnThis(), select: jest.fn().mockReturnThis(),
        single: async () => ({ data: null, error: new Error('offline') }) } as any);
    const result = await MessageService.sendChat('me', 'you', 'hello', null);
    expect(result.data).toBeNull();
    expect(result.error).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
});

test('inbox reads every page of conversation summaries', async () => {
    const data = Array.from({ length: 201 }, (_, i) => ({
        partner_id: String(i), content: 'hi', unread_count: 2, created_at: new Date().toISOString(),
    }));
    const range = jest.fn((start, end) => ({ data: data.slice(start, end + 1) }));
    jest.mocked(supabase.rpc).mockReturnValue({ order: jest.fn().mockReturnThis(), range } as any);
    const result = await MessageService.listConversations();
    expect(result.data).toHaveLength(201);
    expect(result.data[200]).toMatchObject({ id: '200', unreadCount: 2 });
});

test('loads newest first with a stable cursor, displays oldest first and does not acknowledge the lookahead', async () => {
    const rows = Array.from({ length: 41 }, (_, i) => ({
        id: String(100 - i), sender_id: 'them', receiver_id: 'me', content: 'hi',
        created_at: '2026-01-01T00:00:00Z', is_read: false,
    }));
    const query = {
        select: jest.fn().mockReturnThis(), or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(), limit: jest.fn().mockResolvedValue({ data: rows }),
        update: jest.fn().mockReturnThis(), in: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(),
    };
    from.mockReturnValue(query as any);
    const page = await MessageService.getMessages('me', 'them');
    expect(query.order.mock.calls).toEqual([['created_at', { ascending: false }], ['id', { ascending: false }]]);
    expect(query.limit).toHaveBeenCalledWith(41);
    expect(page.hasMore).toBe(true);
    expect(page.data.map(m => m.id)).toEqual(rows.slice(0, 40).reverse().map(m => m.id));
    expect(query.update).not.toHaveBeenCalled();
    await MessageService.acknowledgeMessages('me', 'them', [...page.data, { ...rows[0], sender_id: 'me', id: 'mine' }]);
    expect(query.in).toHaveBeenCalledWith('id', page.data.map(m => m.id));
    await MessageService.getMessages('me', 'them', page.data[0]);
    expect(query.or).toHaveBeenCalledWith('created_at.lt.2026-01-01T00:00:00Z,and(created_at.eq.2026-01-01T00:00:00Z,id.lt.61)');
});

test('failed chat fetch preserves the error and does not send a read receipt', async () => {
    const error = new Error('offline');
    from.mockImplementation(() => { throw error; });
    expect(await MessageService.getMessages('me', 'them')).toMatchObject({ data: [], error });
    expect(from).toHaveBeenCalledTimes(1);
});
