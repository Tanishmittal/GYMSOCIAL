export type Coords = {
    lat: number;
    lng: number;
};

function isValidCoords(lat: number, lng: number): boolean {
    return (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
    );
}

/**
 * Extracts latitude and longitude from common full Google Maps URLs.
 * Prefers exact place pin (!3d/!4d) over viewport center (@lat,lng).
 */
export function parseMapCoords(rawUrl?: string | null): Coords | null {
    if (!rawUrl) return null;
    const url = rawUrl.trim();
    if (!url) return null;

    // 1. Exact place pin coordinates: ...!3d28.4595!4d77.0266...
    const placePin = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    if (placePin) {
        const lat = Number(placePin[1]);
        const lng = Number(placePin[2]);
        if (isValidCoords(lat, lng)) return { lat, lng };
    }

    // 2. Query parameters: ?q=lat,lng, &query=lat,lng, &ll=lat,lng, &center=lat,lng
    const queryMatch = url.match(/[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?)(?:%2C|,)\s*(-?\d+(?:\.\d+)?)/i);
    if (queryMatch) {
        const lat = Number(queryMatch[1]);
        const lng = Number(queryMatch[2]);
        if (isValidCoords(lat, lng)) return { lat, lng };
    }

    // 3. Viewport center: .../@28.4595,77.0266,17z/...
    const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (atMatch) {
        const lat = Number(atMatch[1]);
        const lng = Number(atMatch[2]);
        if (isValidCoords(lat, lng)) return { lat, lng };
    }

    return null;
}

/**
 * Returns true for shortened Google Maps share links that require redirect resolution.
 */
export function isShortMapUrl(rawUrl?: string | null): boolean {
    if (!rawUrl) return false;
    try {
        const parsed = new URL(rawUrl.trim());
        const host = parsed.hostname.toLowerCase();
        return host === 'maps.app.goo.gl' || (host === 'goo.gl' && parsed.pathname.startsWith('/maps'));
    } catch {
        return false;
    }
}

/**
 * Calculates great-circle distance in kilometers between two coordinates.
 */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export function formatDistanceKm(km: number): string {
    if (!Number.isFinite(km) || km < 0) return '';
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}
