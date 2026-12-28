import { File } from 'expo-file-system';

export function photoLimits(bucket: string, path: string) {
    if (bucket === 'avatars' || (bucket === 'gyms' && path === 'logos')) return [512, 512, 80, 128];
    if (bucket === 'posts' || (bucket === 'gyms' && path === 'events')) return [1440, 1440, 350, 480];
    if (bucket === 'stories') return [1080, 1920, 400, 480];
    if (bucket === 'progress_photos') return [1920, 1920, 550, 0];
    return [1600, 1600, 400, 0];
}

async function encode(uri: string, maxWidth: number, maxHeight: number, targetKB: number) {
    const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
    const context = ImageManipulator.manipulate(uri, { maxWidth, maxHeight });
    try {
        const image = await context.renderAsync();
        try {
            let best: ArrayBuffer | undefined;
            for (const compress of [0.82, 0.68, 0.54]) {
                const result = await image.saveAsync({ format: SaveFormat.WEBP, compress });
                const file = new File(result.uri);
                try {
                    if (!file.size) throw new Error('Empty photo');
                    if (!best || file.size < best.byteLength) best = await file.arrayBuffer();
                    if (best.byteLength <= targetKB * 1024) break;
                } finally {
                    file.delete();
                }
            }
            if (!best) throw new Error('Unable to encode photo');
            return best;
        } finally {
            image.release();
        }
    } finally {
        context.release();
    }
}

// Gym galleries can submit multiple uploads together. Keep only one decoder active.
let pending = Promise.resolve();
export function preparePhoto(bucket: string, path: string, uri: string) {
    const job = pending.then(async () => {
        const [width, height, kb, preview] = photoLimits(bucket, path);
        const full = await encode(uri, width, height, kb);
        const thumb = preview
            ? await encode(uri, preview, preview, preview === 128 ? 15 : 70).catch(() => null)
            : null;
        return { full, thumb: thumb && thumb.byteLength < full.byteLength ? thumb : null };
    });
    pending = job.then(() => {}, () => {});
    return job;
}
