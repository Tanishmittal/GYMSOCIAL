import { supabase } from './client';

export type ApproxLocation = {
    city: string | null;
    region: string | null;
    country: string | null;
    lat: number | null;
    lng: number | null;
};

let cachedLocation: ApproxLocation | null | undefined;
let inflight: Promise<ApproxLocation | null> | null = null;

export const LocationService = {
    /**
     * Fetches approximate city-level location via IP (no runtime permission required).
     * Cached in memory for the current app session. Intended for rough ordering only,
     * not exact distance badges.
     */
    async getApproxLocation(): Promise<ApproxLocation | null> {
        if (cachedLocation !== undefined) return cachedLocation;
        if (inflight) return inflight;

        inflight = (async () => {
            try {
                const { data, error } = await supabase.functions.invoke('approx-location');
                if (error || !data) {
                    cachedLocation = null;
                    return null;
                }
                const loc: ApproxLocation = {
                    city: typeof data.city === 'string' ? data.city : null,
                    region: typeof data.region === 'string' ? data.region : null,
                    country: typeof data.country === 'string' ? data.country : null,
                    lat: typeof data.lat === 'number' ? data.lat : null,
                    lng: typeof data.lng === 'number' ? data.lng : null,
                };
                cachedLocation = loc.lat != null && loc.lng != null ? loc : null;
                return cachedLocation;
            } catch {
                cachedLocation = null;
                return null;
            } finally {
                inflight = null;
            }
        })();

        return inflight;
    },

    clearCache() {
        cachedLocation = undefined;
    },
};
