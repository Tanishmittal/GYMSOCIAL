import { resolveExerciseVideoUri } from '../exercise-video.util';

const legacyPreview = 'https://nhfzzqhmoyed3wnl.public.blob.vercel-storage.com/exercises/abdominals-stretch-variation-four/video-preview-3ndMjPigcldO6h1cbciIbGHgY4JJ2i.mp4';

describe('exercise video source', () => {
    it('uses the verified alternate preview in development', () => {
        expect(resolveExerciseVideoUri(legacyPreview, true)).toBe(
            'https://nhfzzqhmoyed3wnl.public.blob.vercel-storage.com/exercises/abdominals-stretch-variation-four/video-watermarked-PJOusuAmTIM295Fn9I2SA8X0NIaP9O.mp4'
        );
    });

    it('keeps delivery URLs and release sources intact', () => {
        const delivery = 'https://media.example.com/videos/exercise.mp4?signature=example';
        expect(resolveExerciseVideoUri(legacyPreview, false)).toBe(legacyPreview);
        expect(resolveExerciseVideoUri(delivery, true)).toBe(delivery);
    });
});
