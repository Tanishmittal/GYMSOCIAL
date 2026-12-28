import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function getClientIp(req: Request): string | null {
    const cfIp = req.headers.get('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp;

    const forwarded = req.headers.get('x-forwarded-for');
    if (forwarded) {
        const first = forwarded.split(',')[0]?.trim();
        if (first) return first;
    }

    const realIp = req.headers.get('x-real-ip')?.trim();
    return realIp || null;
}

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    const empty = { city: null, region: null, country: null, lat: null, lng: null };

    try {
        const ip = getClientIp(req);
        if (!ip || ip === '127.0.0.1' || ip === '::1') {
            return new Response(JSON.stringify(empty), {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
            headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
            return new Response(JSON.stringify(empty), {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const data = await res.json();
        if (!data || data.success === false) {
            return new Response(JSON.stringify(empty), {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const lat = typeof data.latitude === 'number' ? data.latitude : null;
        const lng = typeof data.longitude === 'number' ? data.longitude : null;

        return new Response(
            JSON.stringify({
                city: typeof data.city === 'string' ? data.city : null,
                region: typeof data.region === 'string' ? data.region : null,
                country: typeof data.country === 'string' ? data.country : null,
                lat,
                lng,
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    } catch {
        return new Response(JSON.stringify(empty), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
