import { withTimeout } from '../with-timeout';

describe('network deadline', () => {
    beforeEach(() => { jest.useFakeTimers(); });
    afterEach(() => { jest.useRealTimers(); });

    it('releases a stalled read and allows a new attempt', async () => {
        const pending = withTimeout(new Promise(() => {}));
        jest.advanceTimersByTime(12000);
        await expect(pending).rejects.toThrow('Connection timed out');
        await expect(withTimeout(Promise.resolve(42))).resolves.toBe(42);
        expect(jest.getTimerCount()).toBe(0);
    });

    it('keeps the original failure without retrying the operation', async () => {
        const request = jest.fn().mockRejectedValue(new Error('offline'));
        await expect(withTimeout(request())).rejects.toThrow('offline');
        expect(request).toHaveBeenCalledTimes(1);
        expect(jest.getTimerCount()).toBe(0);
    });
});
