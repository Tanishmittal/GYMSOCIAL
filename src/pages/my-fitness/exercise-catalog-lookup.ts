import exerciseCatalog from '@/constants/exercise-catalog.json';

interface CatalogEntry {
    name?: string;
    gifUrl?: string;
    mediaUrl?: string;
    gif_url?: string;
    media_url?: string;
    posterUrl?: string;
}

export interface ExerciseMediaUrls {
    gifUrl?: string;
    posterUrl?: string;
}

const indexedCatalog = (exerciseCatalog as CatalogEntry[]).map((entry) => ({
    entry,
    lowerName: (entry.name || '').toLowerCase(),
}));

const mediaCache = new Map<string, ExerciseMediaUrls>();

/**
 * Looks up exercise media URLs from the local catalog by name with caching.
 */
export function getExerciseMediaByName(name: string): ExerciseMediaUrls {
    if (!name) return {};
    const clean = name.replace(/\s*\(\d+x[^)]+\)/gi, '').trim().toLowerCase();
    if (!clean) return {};

    const cached = mediaCache.get(clean);
    if (cached) return cached;

    let match = indexedCatalog.find(
        ({ lowerName }) => lowerName === clean || clean.includes(lowerName) || lowerName.includes(clean),
    )?.entry;

    if (!match) {
        const tokens = clean.split(/\s+/).filter((t) => t.length > 2);
        let bestScore = 0;
        let bestMatch: CatalogEntry | undefined;
        for (const item of indexedCatalog) {
            let score = 0;
            for (const token of tokens) {
                if (item.lowerName.includes(token)) score++;
            }
            if (score > bestScore) {
                bestScore = score;
                bestMatch = item.entry;
            }
        }
        if (bestScore >= Math.min(2, tokens.length)) {
            match = bestMatch;
        }
    }

    const result: ExerciseMediaUrls = match
        ? {
              gifUrl: match.gifUrl || match.mediaUrl || match.gif_url || match.media_url,
              posterUrl: match.posterUrl || match.mediaUrl,
          }
        : {};
    mediaCache.set(clean, result);
    return result;
}
