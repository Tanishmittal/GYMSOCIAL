import { formatPost } from '../format-post';
import { calculateLikeState } from '../like-logic';

// Mock formatTimeAgo since it's a utility
jest.mock('@/utils/date', () => ({
    formatTimeAgo: () => '2h ago'
}));

describe('Social Domain', () => {
    describe('formatPost', () => {
        const mockRow = {
            id: 'p1',
            author_id: 'u1',
            author: {
                id: 'u1',
                full_name: 'John Doe',
                username: 'johnd',
                avatar_url: 'https://avatar.com/1',
                is_verified: true,
                location: 'London'
            },
            content: 'Great workout!',
            image_url: 'https://img.com/1',
            location: 'Gym X',
            created_at: '2023-01-01T10:00:00Z',
            likes: [{ count: 10 }],
            comments: [{ count: 5 }],
            user_has_liked: [{ user_id: 'me' }],
            achievement: 'PR set',
            stats: [{ label: 'Bench', value: '100kg' }]
        };

        it('should format a valid post correctly', () => {
            const result = formatPost(mockRow, 'me');
            expect(result).not.toBeNull();
            expect(result?.id).toBe('p1');
            expect(result?.user.name).toBe('John Doe');
            expect(result?.hasLiked).toBe(true);
            expect(result?.likesCount).toBe(10);
            expect(result?.stats).toHaveLength(1);
        });

        it('should return null if author is missing', () => {
            const invalidRow = { ...mockRow, author: null };
            const result = formatPost(invalidRow, 'me');
            expect(result).toBeNull();
        });

        it('should handle missing optional fields with defaults', () => {
            const minimalRow = {
                id: 'p2',
                author_id: 'u2',
                author: { id: 'u2' }, // Minimal author
                created_at: '2023-01-01T10:00:00Z'
            };
            const result = formatPost(minimalRow, 'other');
            expect(result?.user.name).toBe('Unknown User');
            expect(result?.likesCount).toBe(0);
            expect(result?.hasLiked).toBe(false);
            expect(result?.stats).toEqual([]);
        });

        it('should correctly identify if the current user has liked the post', () => {
            const resultLiked = formatPost(mockRow, 'me');
            const resultNotLiked = formatPost(mockRow, 'someone-else');
            expect(resultLiked?.hasLiked).toBe(true);
            expect(resultNotLiked?.hasLiked).toBe(false);
        });
    });

    describe('calculateLikeState', () => {
        it('should increment count and set hasLiked to true when currently not liked', () => {
            const state = calculateLikeState(10, false);
            expect(state.likesCount).toBe(11);
            expect(state.hasLiked).toBe(true);
        });

        it('should decrement count and set hasLiked to false when currently liked', () => {
            const state = calculateLikeState(10, true);
            expect(state.likesCount).toBe(9);
            expect(state.hasLiked).toBe(false);
        });

        it('should not allow count to go below zero when unliking', () => {
            const state = calculateLikeState(0, true);
            expect(state.likesCount).toBe(0);
            expect(state.hasLiked).toBe(false);
        });
    });
});
