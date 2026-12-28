const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
]);

const MAX_DESCRIPTION_LENGTH = 500;
const MAX_IMAGE_BASE64_LENGTH = 6_000_000;

interface AnalyzeMealPayload {
    description?: string;
    imageBase64?: string;
    mimeType?: string;
}

interface AnalyzedMealResponse {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    items: string[];
    note?: string;
}

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
}

function toNonNegativeNumber(value: unknown, decimals = 0): number {
    const parsed = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    const factor = 10 ** decimals;
    return Math.round(parsed * factor) / factor;
}

function sanitizeMeal(raw: Record<string, unknown>, fallbackName: string): AnalyzedMealResponse {
    const rawName = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : fallbackName;
    const items = Array.isArray(raw.items)
        ? raw.items.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 8)
        : [];
    const note = typeof raw.note === 'string' && raw.note.trim() ? raw.note.trim().slice(0, 200) : undefined;

    return {
        name: rawName.slice(0, 80),
        calories: toNonNegativeNumber(raw.calories, 0),
        protein: toNonNegativeNumber(raw.protein, 1),
        carbs: toNonNegativeNumber(raw.carbs, 1),
        fats: toNonNegativeNumber(raw.fats, 1),
        items,
        ...(note ? { note } : {}),
    };
}

async function isAuthenticated(request: Request): Promise<boolean> {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return false;

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) return false;

    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
            Authorization: authHeader,
            apikey: anonKey,
        },
    });
    return res.ok;
}

Deno.serve(async (request) => {
    if (request.method === 'OPTIONS') {
        return new Response('ok', { headers: CORS_HEADERS });
    }
    if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    const authed = await isAuthenticated(request);
    if (!authed) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
        return jsonResponse(
            { error: 'AI meal analysis is not configured yet. Add GEMINI_API_KEY to Supabase Edge Function secrets.' },
            503,
        );
    }

    let payload: AnalyzeMealPayload;
    try {
        payload = (await request.json()) as AnalyzeMealPayload;
    } catch {
        return jsonResponse({ error: 'Invalid JSON request body' }, 400);
    }

    const description = typeof payload.description === 'string' ? payload.description.trim() : '';
    const imageBase64 = typeof payload.imageBase64 === 'string' ? payload.imageBase64.trim() : '';
    const mimeType = typeof payload.mimeType === 'string' && ALLOWED_MIME_TYPES.has(payload.mimeType)
        ? payload.mimeType
        : 'image/jpeg';

    if (!description && !imageBase64) {
        return jsonResponse({ error: 'Provide a meal photo or description.' }, 400);
    }
    if (description.length > MAX_DESCRIPTION_LENGTH) {
        return jsonResponse({ error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or less.` }, 400);
    }
    if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
        return jsonResponse({ error: 'Image is too large. Please choose a smaller photo.' }, 413);
    }

    const prompt = [
        'You are a practical nutrition estimator for a fitness app.',
        'Estimate total calories and macros (protein, carbs, fats in grams) for the meal shown and/or described.',
        'Handle both global and Indian home-cooked meals accurately (roti, dal, rice, paneer, eggs, chicken, whey, etc.).',
        'Use realistic standard portions when exact weights are not provided.',
        'Return ONLY valid JSON with this exact shape:',
        '{"name":"Short meal name","calories":450,"protein":30,"carbs":45,"fats":15,"items":["2 roti","1 bowl dal"],"note":"Brief portion assumption"}',
        description ? `User meal description: "${description}"` : 'Analyze the attached meal photo.',
    ].join('\n');

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (imageBase64) {
        parts.push({
            inline_data: {
                mime_type: mimeType,
                data: imageBase64,
            },
        });
    }

    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    try {
        const geminiRes = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiApiKey,
            },
            body: JSON.stringify({
                contents: [{ role: 'user', parts }],
                generationConfig: {
                    temperature: 0.2,
                    responseMimeType: 'application/json',
                },
            }),
        });

        if (!geminiRes.ok) {
            let reason = `HTTP ${geminiRes.status}`;
            try {
                const errJson = await geminiRes.json() as { error?: { message?: string; status?: string } };
                if (errJson?.error?.message) {
                    reason = `${geminiRes.status}: ${errJson.error.message}`;
                }
            } catch {
                // Keep HTTP status only
            }
            console.error('Gemini API error:', reason);
            const safeReason = reason.replaceAll(geminiApiKey, '[REDACTED]').slice(0, 180);
            return jsonResponse({ error: `Could not analyze meal (${safeReason}).` }, 502);
        }

        const geminiJson = await geminiRes.json();
        const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof rawText !== 'string' || !rawText.trim()) {
            return jsonResponse({ error: 'AI returned an empty estimate. Try a clearer photo or description.' }, 502);
        }

        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        return jsonResponse(sanitizeMeal(parsed, description || 'Logged Meal'));
    } catch {
        return jsonResponse({ error: 'Could not parse AI meal estimate. Try again or enter manually.' }, 502);
    }
});
