import { SocialService } from '../social.service';
import { NotificationsService } from '../notifications.service';
import { supabase } from '../client';

jest.mock('../storage.service', () => ({ StorageService: {} }));
jest.mock('@/domains', () => jest.requireActual('@/domains/social/format-post'));
jest.mock('../client', () => ({ supabase: {
    from: jest.fn(),
    auth: { getUser: async () => ({ data: { user: { id: 'viewer' } } }) },
} }));

function query(data: unknown[]) {
    return {
        data, error: null, count: data.length,
        select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(), or: jest.fn().mockReturnThis(),
        not: jest.fn().mockReturnThis(), order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(), range: jest.fn().mockReturnThis(),
    };
}
beforeEach(() => jest.resetAllMocks());

test('Home prioritizes followed gym posts within the page and retains personal posts', async () => {
    const post = { author: { id: 'owner' }, author_id: 'owner', created_at: new Date().toISOString() };
    const posts = query([
        { ...post, id: 'personal', gym: null },
        { ...post, id: 'other', gym: { id: 'other', followed: [] } },
        { ...post, id: 'gym', gym: { id: 'gym', followed: [{ user_id: 'viewer' }] } },
    ]);
    (supabase.from as jest.Mock).mockReturnValueOnce(query([])).mockReturnValueOnce(posts);
    const result = await SocialService.getFeed(3, 0, 'home');
    expect(posts.eq).toHaveBeenCalledWith('gym.followed.user_id', 'viewer');
    expect(result.data?.map(row => row.id)).toEqual(['gym', 'personal', 'other']);
});

test('unified Home keeps personal posts on later pages and excludes muted authors', async () => {
    const posts = query([]);
    (supabase.from as jest.Mock).mockReturnValueOnce(query([{ muted_user_id: 'muted' }])).mockReturnValueOnce(posts);
    await SocialService.getFeed(20, 2, 'home');
    expect(posts.select.mock.calls[0][0]).not.toContain('gym:gyms!gym_id!inner');
    expect(posts.select.mock.calls[0][0]).not.toContain('followed:gym_followers!inner');
    expect(posts.eq).toHaveBeenCalledWith('gym.followed.user_id', 'viewer');
    expect(posts.not).toHaveBeenCalledWith('author_id', 'in', '(muted)');
    expect(posts.range).toHaveBeenCalledWith(40, 59);
});

test('old membership alerts are excluded consistently from both the page and badge', async () => {
    const alerts = query([]);
    (supabase.from as jest.Mock).mockReturnValue(alerts);
    await NotificationsService.listForCurrentUser();
    await NotificationsService.getUnreadCount();
    const filters = alerts.or.mock.calls.map(args => args[0]);
    expect(filters).toHaveLength(2);
    expect(filters[0]).toEqual(filters[1]);
    expect(filters[0]).toContain('gym_join_request');
    expect(filters[0]).toContain('gym_membership_removed');
    expect(filters[0]).not.toMatch(/gym_follow|gym_post|gym_event/);
});
