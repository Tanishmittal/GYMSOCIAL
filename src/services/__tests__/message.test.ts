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
