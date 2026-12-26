// Bounds the UI wait. A timed-out write can still commit, so never retry it automatically.
export async function withTimeout<T>(operation: PromiseLike<T>, ms = 12000): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            operation,
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error('Connection timed out. Check your connection and try again.')), ms);
            }),
        ]);
    } finally {
        clearTimeout(timer);
    }
}
