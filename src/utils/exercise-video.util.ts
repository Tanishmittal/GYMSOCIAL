import developmentPreviews from '@/constants/exercise-development-previews.json';

const LEGACY_MOVEKIT_PREVIEW = /^(https:\/\/nhfzzqhmoyed3wnl\.public\.blob\.vercel-storage\.com\/exercises\/([a-z0-9-]+)\/)video-preview-[a-z0-9]+\.mp4(?:[?#].*)?$/i;
const previewFiles: Readonly<Partial<Record<string, string>>> = developmentPreviews;

export function resolveExerciseVideoUri(uri: string, development: boolean): string {
    // MoveKit's public preview endpoints are for evaluation during development.
    const match = development ? uri.match(LEGACY_MOVEKIT_PREVIEW) : null;
    if (!match) return uri;
    const file = previewFiles[match[2]];
    return file ? `${match[1]}${file}` : uri;
}
