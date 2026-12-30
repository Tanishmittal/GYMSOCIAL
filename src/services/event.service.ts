import { parseMapCoords } from '@/utils/map-coords';
import { aggregateCount } from '@/utils/aggregate-count';
import { supabase } from './client';

function normalizeEventImages(row: { image_urls?: string[] | null; image_url?: string | null }): string[] {
    if (Array.isArray(row.image_urls) && row.image_urls.length > 0) {
        return row.image_urls.filter((url): url is string => typeof url === 'string' && url.length > 0);
    }
    return row.image_url ? [row.image_url] : [];
}

function mapEvent(e: any, isAttending: boolean) {
    const attendeeCount = aggregateCount(e.attendee_count);
    const imageUrls = normalizeEventImages(e);
    return {
        id: e.id,
        gymId: e.gym_id,
        gymOwnerId: e.gym?.owner_id || null,
        title: e.title,
        description: e.description,
        imageUrl: imageUrls[0] || null,
        imageUrls,
        startsAt: e.starts_at,
        endsAt: e.ends_at,
        location: e.location,
        mapUrl: e.map_url || null,
        coords: parseMapCoords(e.map_url) ?? parseMapCoords(e.gym?.map_url),
        maxCapacity: e.max_capacity ?? 30,
        gymName: e.gym?.name || '',
        gymImageUrl: e.gym?.config?.logoUrl || e.gym?.image_url || null,
        attendeeCount,
        isAttending: isAttending,
    };
}

export const EventService = {
    async getEvents(limit = 20, offset = 0, userId?: string) {
        const { data, error } = await supabase
            .from('events')
            .select(`
                *,
                gym:gyms(name, image_url, owner_id, config, map_url),
                attendee_count:event_attendees(count)
            `)
            .or(`starts_at.gte.${new Date().toISOString()},ends_at.gt.${new Date().toISOString()}`)
            .order('starts_at', { ascending: true })
            .order('id', { ascending: true })
            .range(offset, offset + limit - 1);

        if (error) return { data: null, error };

        const joined = new Set<string>();
        if (userId && data?.length) {
            const result = await supabase.from('event_attendees').select('event_id')
                .eq('user_id', userId).in('event_id', data.map(e => e.id));
            if (result.error) return { data: null, error: result.error };
            result.data?.forEach(row => joined.add(row.event_id));
        }
        const events = (data || []).map(e => mapEvent(e, joined.has(e.id)));

        return { data: events, error: null };
    },

    async getCreatedEvents(userId: string, limit = 30, offset = 0) {
        const result = await supabase.from('events').select(`
            *, gym:gyms!inner(name, image_url, owner_id, config, map_url),
            attendee_count:event_attendees(count)
        `).eq('gym.owner_id', userId).order('starts_at', { ascending: false })
            .order('id', { ascending: true }).range(offset, offset + limit - 1);
        if (result.error) return { data: null, error: result.error };
        const rows = result.data ?? [];
        if (!rows.length) return { data: [], error: null };
        const memberships = await supabase.from('event_attendees').select('event_id')
            .eq('user_id', userId).in('event_id', rows.map(row => row.id));
        if (memberships.error) return { data: null, error: memberships.error };
        const joined = new Set((memberships.data ?? []).map(row => row.event_id));
        return { data: rows.map(row => mapEvent(row, joined.has(row.id))), error: null };
    },

    async getMyEvents(userId: string, limit = 30, offset = 0) {
        const memberships = await supabase.from('event_attendees').select('event_id')
            .eq('user_id', userId).order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (memberships.error) return { data: null, error: memberships.error };
        const ids = (memberships.data ?? []).map(row => row.event_id);
        if (!ids.length) return { data: [], error: null };
        const result = await supabase.from('events').select(`
            *, gym:gyms(name, image_url, owner_id, config, map_url),
            attendee_count:event_attendees(count)
        `).in('id', ids);
        if (result.error) return { data: null, error: result.error };
        return { data: (result.data ?? []).map(row => mapEvent(row, true))
            .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt)), error: null };
    },

    async getEvent(id: string, userId?: string) {
        const { data, error } = await supabase
            .from('events')
            .select(`
                *,
                gym:gyms(name, image_url, owner_id, config, map_url),
                attendees:event_attendees(user_id, created_at, profile:profiles(avatar_url, full_name)),
                attendee_count:event_attendees(count)
            `)
            .eq('id', id)
            .maybeSingle();

        if (error) return { data: null, error };
        if (!data) return { data: null, error: new Error('Event not found') };

        const attendeeCount = aggregateCount(data.attendee_count);
        const isAttending = !!userId && (data.attendees || []).some((a: any) => a.user_id === userId);
        const attendees = (data.attendees || []).map((a: any) => ({
            id: a.user_id,
            avatar: a.profile?.avatar_url || '',
            name: a.profile?.full_name || 'Member',
        }));

        const imageUrls = normalizeEventImages(data);
        return {
            data: {
                id: data.id,
                gymId: data.gym_id,
                gymOwnerId: data.gym?.owner_id || null,
                title: data.title,
                description: data.description,
                imageUrl: imageUrls[0] || null,
                imageUrls,
                startsAt: data.starts_at,
                endsAt: data.ends_at,
                location: data.location,
                mapUrl: data.map_url || null,
                maxCapacity: data.max_capacity ?? 30,
                gymName: data.gym?.name || '',
                gymImageUrl: data.gym?.config?.logoUrl || data.gym?.image_url || '',
                attendeeCount,
                attendees,
                isAttending,
            },
            error: null,
        };
    },

    async toggleRSVP(eventId: string, userId: string) {
        const { data: existing, error: lookupError } = await supabase
            .from('event_attendees')
            .select('event_id')
            .eq('event_id', eventId)
            .eq('user_id', userId)
            .maybeSingle();

        if (lookupError) return { isAttending: false, error: lookupError };
        if (existing) {
            const { error } = await supabase
                .from('event_attendees')
                .delete()
                .eq('event_id', eventId)
                .eq('user_id', userId);
            return { isAttending: false, error };
        }

        const { error } = await supabase
            .from('event_attendees')
            .insert({ event_id: eventId, user_id: userId });
        return { isAttending: true, error };
    },

    async getUpcomingEvents(gymId: string, limit = 5) {
        const { data, error } = await supabase
            .from('events')
            .select('*')
            .eq('gym_id', gymId)
            .gte('starts_at', new Date().toISOString())
            .order('starts_at', { ascending: true })
            .limit(limit);

        return { data, error };
    },

    async createEvent(gymId: string, data: { title: string; description?: string; startsAt: string; endsAt?: string | null; location?: string; mapUrl?: string | null; imageUrl?: string; imageUrls?: string[]; maxCapacity?: number }) {
        const urls = data.imageUrls?.length ? data.imageUrls : (data.imageUrl ? [data.imageUrl] : []);
        const { data: created, error } = await supabase
            .from('events')
            .insert({
                gym_id: gymId,
                title: data.title,
                description: data.description,
                starts_at: data.startsAt,
                ends_at: data.endsAt,
                location: data.location,
                map_url: data.mapUrl || null,
                image_url: urls[0] ?? null,
                image_urls: urls,
                max_capacity: data.maxCapacity ?? 30
            })
            .select()
            .single();
        return { data: created, error };
    },

    async updateEvent(eventId: string, data: Partial<{ title: string; description: string; startsAt: string; endsAt: string | null; location: string; mapUrl: string | null; imageUrl: string | null; imageUrls: string[]; maxCapacity: number }>) {
        const payload: any = {};
        if (data.title !== undefined) payload.title = data.title;
        if (data.description !== undefined) payload.description = data.description;
        if (data.startsAt !== undefined) payload.starts_at = data.startsAt;
        if (data.endsAt !== undefined) payload.ends_at = data.endsAt;
        if (data.location !== undefined) payload.location = data.location;
        if (data.mapUrl !== undefined) payload.map_url = data.mapUrl;
        if (data.imageUrls !== undefined) {
            payload.image_urls = data.imageUrls;
            payload.image_url = data.imageUrls[0] ?? null;
        } else if (data.imageUrl !== undefined) {
            payload.image_url = data.imageUrl;
            payload.image_urls = data.imageUrl ? [data.imageUrl] : [];
        }
        if (data.maxCapacity !== undefined) payload.max_capacity = data.maxCapacity;

        const { data: updated, error } = await supabase
            .from('events')
            .update(payload)
            .eq('id', eventId)
            .select()
            .single();
        return { data: updated, error };
    },

    async deleteEvent(eventId: string) {
        const { error } = await supabase.from('events').delete().eq('id', eventId);
        return { error };
    },
};
