import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const ALLOWED_HOSTS = new Set([
    'maps.app.goo.gl',
    'goo.gl',
    'google.com',
    'www.google.com',
    'maps.google.com',
]);

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function isValidCoords(lat: number, lng: number): boolean {
    return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function parseMapCoords(url: string): { lat: number; lng: number } | null {
    const placePin = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    if (placePin) {
        const lat = Number(placePin[1]);
        const lng = Number(placePin[2]);
        if (isValidCoords(lat, lng)) return { lat, lng };
    }

    const queryMatch = url.match(/[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?)(?:%2C|,)\s*(-?\d+(?:\.\d+)?)/i);
    if (queryMatch) {
        const lat = Number(queryMatch[1]);
        const lng = Number(queryMatch[2]);
        if (isValidCoords(lat, lng)) return { lat, lng };
    }

    const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (atMatch) {
        const lat = Number(atMatch[1]);
        const lng = Number(atMatch[2]);
        if (isValidCoords(lat, lng)) return { lat, lng };
    }

    return null;
}

function isAllowedMapUrl(raw: string): boolean {
    try {
        const parsed = new URL(raw);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
        const host = parsed.hostname.toLowerCase();
        if (!ALLOWED_HOSTS.has(host)) return false;
        if (host === 'goo.gl' && !parsed.pathname.startsWith('/maps')) return false;
        return true;
    } catch {
        return false;
    }
}

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const { url } = await req.json().catch(() => ({ url: '' }));
        if (typeof url !== 'string' || !isAllowedMapUrl(url.trim())) {
            return new Response(
                JSON.stringify({ error: 'Invalid or unsupported Google Maps URL' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
            );
        }

        const trimmed = url.trim();
        const direct = parseMapCoords(trimmed);
        if (direct) {
            return new Response(
                JSON.stringify({ resolvedUrl: trimmed, ...direct }),
                { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
            );
        }

        const response = await fetch(trimmed, {
            method: 'GET',
            redirect: 'follow',
            headers: { 'User-Agent': 'GymSocial-MapResolver/1.0' },
        });
        const resolvedUrl = response.url || trimmed;
        const coords = parseMapCoords(resolvedUrl);

        return new Response(
            JSON.stringify({
                resolvedUrl,
                lat: coords?.lat ?? null,
                lng: coords?.lng ?? null,
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    } catch (err) {
        return new Response(
            JSON.stringify({ error: err instanceof Error ? err.message : 'Failed to resolve map link' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    }
});
