import { supabase } from './client';

export const GymService = {
    async getGym(gymId: string) {
        const { data, error } = await supabase
            .from('gyms')
            .select(`
                *,
                amenities:gym_amenities(*),
                plans:gym_plans(*),
                classes:gym_classes(*)
            `)
            .eq('id', gymId)
            .single();

        return { data, error };
    },

    async searchGyms(query: string) {
        if (query.length > 100) {
            return { data: [], error: new Error('Query too long') };
        }

        const { data, error } = await supabase
            .from('gyms')
            .select('id, name, location, rating, image_url')
            .ilike('name', `%${query}%`)
            .limit(20);

        return { data, error };
    },

    async getClassSchedule(gymId: string, date?: string) {
        let query = supabase
            .from('gym_classes')
            .select(`
                *,
                instructor:profiles!instructor_id(full_name, avatar_url)
            `)
            .eq('gym_id', gymId);

        if (date) {
            // Filter by start_time range for specific date
            const startOfDay = new Date(date).toISOString();
            const endOfDay = new Date(new Date(date).setHours(23, 59, 59)).toISOString();
            query = query.gte('start_time', startOfDay).lte('start_time', endOfDay);
        }

        const { data, error } = await query.order('start_time', { ascending: true });
        return { data, error };
    },

    async bookClass(classId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };
        const userId = user.id;
        const { data, error } = await supabase
            .from('bookings')
            .insert({
                class_id: classId,
                user_id: userId,
                status: 'confirmed'
            })
            .select()
            .single();

        return { booking: data, error };
    },

    async getNearbyGyms(limit = 10) {
        const { data, error } = await supabase
            .from('gyms')
            .select('*')
            .order('rating', { ascending: false }) // Fallback to rating if geoloc not implemented
            .limit(limit);

        return { data, error };
    }
};
