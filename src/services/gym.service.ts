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
                classes:gym_classes(*),
                reviews:gym_reviews(*, user:profiles(full_name, avatar_url))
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
            // Filter by start_time range for specific date using strict UTC bounds
            const startOfDay = `${date}T00:00:00.000Z`;
            const endOfDay = `${date}T23:59:59.999Z`;
            query = query.gte('start_time', startOfDay).lte('start_time', endOfDay);
        }

        const { data, error } = await query.order('start_time', { ascending: true });
        return { data, error };
    },

    async bookClass(classId?: string | null, bookingData?: { gymId?: string; bookingDate?: string; bookingType?: string; timeSlot?: string }) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };
        const userId = user.id;

        const insertPayload: any = {
            user_id: userId,
            status: 'confirmed'
        };

        const isUUID = classId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(classId);
        if (isUUID) {
            insertPayload.class_id = classId;
        }

        if (bookingData?.gymId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookingData.gymId)) {
            insertPayload.gym_id = bookingData.gymId;
        }
        if (bookingData?.bookingDate) {
            insertPayload.booking_date = bookingData.bookingDate;
        }
        if (bookingData?.bookingType) {
            insertPayload.booking_type = bookingData.bookingType;
        }

        const { data, error } = await supabase
            .from('bookings')
            .insert(insertPayload)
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

    async getMyGyms() {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { data: [], error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('gyms')
            .select('*')
            .eq('owner_id', user.id)
            .order('created_at', { ascending: false });

        return { data: data || [], error };
    },

    async createGym(formData: GymFormData) {
        // Get current user for owner_id
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        // 1. Insert into gyms core table
        const { data: gym, error: gymError } = await supabase
            .from('gyms')
            .insert({
                name: formData.name,
                description: formData.about,
                address: formData.location,
                image_url: formData.headerUrl,
                owner_id: user.id,
                config: {
                    logoUrl: formData.logoUrl,
                    followers: '0',
                    access: formData.hours || '24/7',
                    gallery: formData.gallery || [],
                    trainers: formData.trainers || [],
                    equipment: formData.equipment || [],
                    classes: formData.classes || [],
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

        // 3. Add plans
        if (formData.pricing?.length > 0) {
            const plans = formData.pricing.map(p => ({
                gym_id: gym.id,
                name: p.name,
                price: parseFloat(String(p.price).replace('$', '')) || 0,
                features: p.period || 'month'
            }));
            const { error: plansError } = await supabase.from('gym_plans').insert(plans);
            if (plansError) console.error('Error saving plans:', plansError);
        }

        return { data: gym, error: null };
    },

    async updateGym(gymId: string, formData: GymFormData) {
        // Fetch existing gym data to preserve config metadata (e.g. followers count)
        const { data: existingGym } = await supabase
            .from('gyms')
            .select('config')
            .eq('id', gymId)
            .maybeSingle();

        const existingConfig = existingGym?.config || {};

        // 1. Update gyms core table
        const { data: gym, error: gymError } = await supabase
            .from('gyms')
            .update({
                name: formData.name,
                description: formData.about,
                address: formData.location,
                image_url: formData.headerUrl,
                config: {
                    ...existingConfig,
                    logoUrl: formData.logoUrl || existingConfig.logoUrl || '',
                    followers: formData.followers || existingConfig.followers || '0',
                    access: formData.hours || existingConfig.access || '24/7',
                    gallery: formData.gallery?.length ? formData.gallery : existingConfig.gallery || [],
                    trainers: formData.trainers?.length ? formData.trainers : existingConfig.trainers || [],
                    equipment: formData.equipment?.length ? formData.equipment : existingConfig.equipment || [],
                    classes: formData.classes?.length ? formData.classes : existingConfig.classes || [],
                    faqs: formData.faqs?.length ? formData.faqs : existingConfig.faqs || [],
                    events: formData.events?.length ? formData.events : existingConfig.events || [],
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

        // 2. Refresh amenities (only when the wizard provided them)
        if (formData.amenities?.length) {
            await supabase.from('gym_amenities').delete().eq('gym_id', gymId);
            await supabase.from('gym_amenities').insert(
                formData.amenities.map((a: string) => ({
                    gym_id: gymId,
                    name: a
                }))
            );
        }

        // 3. Refresh plans (only when the wizard provided them)
        if (formData.pricing?.length) {
            await supabase.from('gym_plans').delete().eq('gym_id', gymId);
            const plans = formData.pricing.map(p => ({
                gym_id: gymId,
                name: p.name,
                price: parseFloat(String(p.price).replace('$', '')) || 0,
                features: p.period || 'month'
            }));
            const { error: plansError } = await supabase.from('gym_plans').insert(plans);
            if (plansError) console.error('Error updating plans:', plansError);
        }

        return { data: gym, error: null };
    },

    async submitReview(gymId: string, rating: number, content: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        // 1. Insert the review
        const { data: review, error: reviewError } = await supabase
            .from('gym_reviews')
            .insert({
                gym_id: gymId,
                user_id: user.id,
                rating,
                content
            })
            .select()
            .single();

        if (reviewError) return { error: reviewError };

        // 2. Recalculate average rating for the gym
        const { data: reviews } = await supabase
            .from('gym_reviews')
            .select('rating')
            .eq('gym_id', gymId);

        if (reviews && reviews.length > 0) {
            const avg = reviews.reduce((acc, r) => acc + (r.rating || 0), 0) / reviews.length;

            // 3. Update the gyms table with the new average
            const { error: updateError } = await supabase
                .from('gyms')
                .update({ rating: Number(avg.toFixed(1)) })
                .eq('id', gymId);

            if (updateError) return { error: updateError };
        }

        return { data: review, error: null };
    },

    async deleteGym(gymId: string) {
        const { error } = await supabase.rpc('delete_gym_cascade', { target_gym_id: gymId });
        return { error };
    },

    // ========== OWNER MANAGEMENT METHODS ==========
    async addGymClass(gymId: string, data: { name: string; startTime: string; durationMinutes?: number; capacity?: number }) {
        const { data: created, error } = await supabase
            .from('gym_classes')
            .insert({
                gym_id: gymId,
                name: data.name,
                start_time: data.startTime,
                duration_minutes: data.durationMinutes ?? 60,
                capacity: data.capacity ?? 20
            })
            .select()
            .single();
        return { data: created, error };
    },

    async updateGymClass(classId: string, data: { name?: string; startTime?: string; durationMinutes?: number; capacity?: number }) {
        const payload: any = {};
        if (data.name !== undefined) payload.name = data.name;
        if (data.startTime !== undefined) payload.start_time = data.startTime;
        if (data.durationMinutes !== undefined) payload.duration_minutes = data.durationMinutes;
        if (data.capacity !== undefined) payload.capacity = data.capacity;

        const { data: updated, error } = await supabase
            .from('gym_classes')
            .update(payload)
            .eq('id', classId)
            .select()
            .single();
        return { data: updated, error };
    },

    async deleteGymClass(classId: string) {
        const { error } = await supabase.from('gym_classes').delete().eq('id', classId);
        return { error };
    },

    async addGymPlan(gymId: string, data: { name: string; price: number; features?: string }) {
        const { data: created, error } = await supabase
            .from('gym_plans')
            .insert({ gym_id: gymId, name: data.name, price: data.price, features: data.features || '' })
            .select()
            .single();
        return { data: created, error };
    },

    async updateGymPlan(planId: string, data: { name?: string; price?: number; features?: string }) {
        const payload: any = {};
        if (data.name !== undefined) payload.name = data.name;
        if (data.price !== undefined) payload.price = data.price;
        if (data.features !== undefined) payload.features = data.features;

        const { data: updated, error } = await supabase
            .from('gym_plans')
            .update(payload)
            .eq('id', planId)
            .select()
            .single();
        return { data: updated, error };
    },

    async deleteGymPlan(planId: string) {
        const { error } = await supabase.from('gym_plans').delete().eq('id', planId);
        return { error };
    },

    async addAmenity(gymId: string, name: string) {
        const { data, error } = await supabase
            .from('gym_amenities')
            .insert({ gym_id: gymId, name })
            .select()
            .single();
        return { data, error };
    },

    async removeAmenity(amenityId: string) {
        const { error } = await supabase.from('gym_amenities').delete().eq('id', amenityId);
        return { error };
    },

    async updateConfig(gymId: string, partial: Record<string, any>) {
        const { data: existing } = await supabase
            .from('gyms')
            .select('config')
            .eq('id', gymId)
            .maybeSingle();

        const { data, error } = await supabase
            .from('gyms')
            .update({ config: { ...(existing?.config || {}), ...partial } })
            .eq('id', gymId)
            .select()
            .single();
        return { data, error };
    },

    // ========== FOLLOW METHODS ==========
    async followGym(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { error } = await supabase
            .from('gym_followers')
            .insert({ gym_id: gymId, user_id: user.id });

        return { error };
    },

    async unfollowGym(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { error } = await supabase
            .from('gym_followers')
            .delete()
            .eq('gym_id', gymId)
            .eq('user_id', user.id);

        return { error };
    },

    async isFollowingGym(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { isFollowing: false };

        const { data } = await supabase
            .from('gym_followers')
            .select('gym_id')
            .eq('gym_id', gymId)
            .eq('user_id', user.id)
            .maybeSingle();

        return { isFollowing: !!data };
    },

    async getFollowerCount(gymId: string) {
        const { count, error } = await supabase
            .from('gym_followers')
            .select('*', { count: 'exact', head: true })
            .eq('gym_id', gymId);

        return { count: count || 0, error };
    },

    // ========== MEMBERSHIP METHODS ==========
    async requestToJoin(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('gym_members')
            .insert({ gym_id: gymId, user_id: user.id, status: 'pending', role: 'member' })
            .select()
            .single();

        return { data, error };
    },

    async getMembershipStatus(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { status: null };

        const { data } = await supabase
            .from('gym_members')
            .select('status, role')
            .eq('gym_id', gymId)
            .eq('user_id', user.id)
            .maybeSingle();

        return { status: data?.status || null, role: data?.role || null };
    },

    async leaveGym(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { error } = await supabase
            .from('gym_members')
            .delete()
            .eq('gym_id', gymId)
            .eq('user_id', user.id);

        return { error };
    },

    async getGymMembers(gymId: string) {
        const { data, error } = await supabase
            .from('gym_members')
            .select('*, user:profiles(id, full_name, avatar_url)')
            .eq('gym_id', gymId)
            .eq('status', 'active');

        return { data: data || [], error };
    },

    async getPendingRequests(gymId: string) {
        const { data, error } = await supabase
            .from('gym_members')
            .select('*, user:profiles(id, full_name, avatar_url)')
            .eq('gym_id', gymId)
            .eq('status', 'pending');

        return { data: data || [], error };
    },

    async approveMember(membershipId: string) {
        const { error } = await supabase
            .from('gym_members')
            .update({ status: 'active' })
            .eq('id', membershipId);

        return { error };
    },

    async rejectMember(membershipId: string) {
        const { error } = await supabase
            .from('gym_members')
            .update({ status: 'rejected' })
            .eq('id', membershipId);

        return { error };
    },

    async removeMember(membershipId: string) {
        const { error } = await supabase
            .from('gym_members')
            .delete()
            .eq('id', membershipId);

        return { error };
    },

    // ========== OWNERSHIP CHECK ==========
    async isGymOwner(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { isOwner: false };

        const { data } = await supabase
            .from('gyms')
            .select('owner_id')
            .eq('id', gymId)
            .single();

        return { isOwner: data?.owner_id === user.id };
    }
};
