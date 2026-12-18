import { aggregateCount } from '@/utils/aggregate-count';
import { supabase } from './client';

export const EventService = {
    async getEvents(limit = 20) {
        const { data, error } = await supabase
            .from('events')
            .select(`
                *,
                gym:gyms(name, image_url),
                attendee_count:event_attendees(count)
            `)
            .gte('starts_at', new Date().toISOString())
            .order('starts_at', { ascending: true })
            .limit(limit);

        if (error) return { data: null, error };

        const events = (data || []).map((e: any) => {
            const attendeeCount = aggregateCount(e.attendee_count);
            return {
                id: e.id,
                title: e.title,
                description: e.description,
                imageUrl: e.image_url,
                startsAt: e.starts_at,
                endsAt: e.ends_at,
                location: e.location,
                maxCapacity: e.max_capacity ?? 30,
                gymName: e.gym?.name || '',
                attendeeCount,
            };
        });

        return { data: events, error: null };
    },

    async getEvent(id: string, userId?: string) {
        const { data, error } = await supabase
            .from('events')
            .select(`
                *,
                gym:gyms(name, image_url),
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

        return {
            data: {
                id: data.id,
                title: data.title,
                description: data.description,
                imageUrl: data.image_url,
                startsAt: data.starts_at,
                endsAt: data.ends_at,
                location: data.location,
                maxCapacity: data.max_capacity ?? 30,
                gymName: data.gym?.name || '',
                gymImageUrl: data.gym?.image_url || '',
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

    async createEvent(gymId: string, data: { title: string; description?: string; startsAt: string; endsAt?: string; location?: string; imageUrl?: string; maxCapacity?: number }) {
        const { data: created, error } = await supabase
            .from('events')
            .insert({
                gym_id: gymId,
                title: data.title,
                description: data.description,
                starts_at: data.startsAt,
                ends_at: data.endsAt,
                location: data.location,
                image_url: data.imageUrl,
                max_capacity: data.maxCapacity ?? 30
            })
            .select()
            .single();
        return { data: created, error };
    },

    async updateEvent(eventId: string, data: Partial<{ title: string; description: string; startsAt: string; endsAt: string; location: string; imageUrl: string; maxCapacity: number }>) {
        const payload: any = {};
        if (data.title !== undefined) payload.title = data.title;
        if (data.description !== undefined) payload.description = data.description;
        if (data.startsAt !== undefined) payload.starts_at = data.startsAt;
        if (data.endsAt !== undefined) payload.ends_at = data.endsAt;
        if (data.location !== undefined) payload.location = data.location;
        if (data.imageUrl !== undefined) payload.image_url = data.imageUrl;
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