import { GymFormData } from '@/types';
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

    async bookTrainer(trainerId: string, bookingDate?: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('bookings')
            .insert({
                trainer_id: trainerId,
                user_id: user.id,
                booking_date: bookingDate,
                status: 'pending'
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
    },

    async createGym(formData: GymFormData) {
        // 1. Insert into gyms core table
        const { data: gym, error: gymError } = await supabase
            .from('gyms')
            .insert({
                name: formData.name,
                description: formData.about,
                address: formData.location,
                image_url: formData.headerUrl,
                config: {
                    logoUrl: formData.logoUrl,
                    followers: '0',
                    access: formData.hours || '24/7',
                    gallery: formData.gallery || [],
                    trainers: formData.trainers || [],
                    equipment: formData.equipment || [],
                    faqs: formData.faqs || [],
                    events: formData.events || [],
                    contact: {
                        phone: formData.contactPhone,
                        email: formData.contactEmail,
                        website: formData.website,
                        instagram: formData.instagram,
                        facebook: formData.facebook
                    }
                }
            })
            .select()
            .single();

        if (gymError) return { error: gymError };

        // 2. Insert amenities
        if (formData.amenities?.length > 0) {
            await supabase.from('gym_amenities').insert(
                formData.amenities.map((a: string) => ({
                    gym_id: gym.id,
                    name: a
                }))
            );
        }

        // 3. Insert plans (parsing "Name - Price / Period")
        if (formData.pricing?.length > 0) {
            const plans = formData.pricing.map((p: string) => {
                const parts = p.split('-').map(s => s.trim());
                const priceStr = parts[1] ? parts[1].split('/')[0].trim().replace('$', '') : '0';
                return {
                    gym_id: gym.id,
                    name: parts[0] || 'Member Plan',
                    price: parseFloat(priceStr) || 0,
                    features: parts[1] || ''
                };
            });
            await supabase.from('gym_plans').insert(plans);
        }

        return { data: gym, error: null };
    },

    async updateGym(gymId: string, formData: GymFormData) {
        // 1. Update gyms core table
        const { data: gym, error: gymError } = await supabase
            .from('gyms')
            .update({
                name: formData.name,
                description: formData.about,
                address: formData.location,
                image_url: formData.headerUrl,
                config: {
                    logoUrl: formData.logoUrl,
                    followers: formData.followers || '0',
                    access: formData.hours || '24/7',
                    gallery: formData.gallery || [],
                    trainers: formData.trainers || [],
                    equipment: formData.equipment || [],
                    faqs: formData.faqs || [],
                    events: formData.events || [],
                    contact: {
                        phone: formData.contactPhone,
                        email: formData.contactEmail,
                        website: formData.website,
                        instagram: formData.instagram,
                        facebook: formData.facebook
                    }
                }
            })
            .eq('id', gymId)
            .select()
            .single();

        if (gymError) return { error: gymError };

        // 2. Refresh amenities (simple approach: delete and re-insert)
        await supabase.from('gym_amenities').delete().eq('gym_id', gymId);
        if (formData.amenities?.length > 0) {
            await supabase.from('gym_amenities').insert(
                formData.amenities.map((a: string) => ({
                    gym_id: gymId,
                    name: a
                }))
            );
        }

        // 3. Refresh plans
        await supabase.from('gym_plans').delete().eq('gym_id', gymId);
        if (formData.pricing?.length > 0) {
            const plans = formData.pricing.map((p: string) => {
                const parts = p.split('-').map(s => s.trim());
                const priceStr = parts[1] ? parts[1].split('/')[0].trim().replace('$', '') : '0';
                return {
                    gym_id: gymId,
                    name: parts[0] || 'Member Plan',
                    price: parseFloat(priceStr) || 0,
                    features: parts[1] || ''
                };
            });
            await supabase.from('gym_plans').insert(plans);
        }

        return { data: gym, error: null };
        return { data: gym, error: null };
    },

    async submitReview(gymId: string, rating: number, content: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('gym_reviews')
            .insert({
                gym_id: gymId,
                user_id: user.id,
                rating,
                content
            })
            .select()
            .single();

        return { data, error };
    }
};
