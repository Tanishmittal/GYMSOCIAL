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
                classes:gym_classes(*, instructor:profiles!instructor_id(full_name, avatar_url)),
                reviews:gym_reviews(*, user:profiles(full_name, avatar_url))
            `)
            .eq('id', gymId)
            .order('created_at', { referencedTable: 'gym_reviews', ascending: false })
            .limit(50, { referencedTable: 'gym_reviews' })
            .single();

        return { data, error };
    },

    async getNearbyGyms(limit = 10) {
        const { data, error } = await supabase
            .from('gyms')
            .select('*')
            .order('rating', { ascending: false })
            .limit(limit);

        return { data: data || [], error };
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

    async listManagedGymSummaries(ownerId: string, signal: AbortSignal) {
        return supabase.from('gyms')
            .select('id, name, image_url, config')
            .eq('owner_id', ownerId)
            .order('created_at', { ascending: false })
            .abortSignal(signal);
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
                    gallery: formData.gallery !== undefined ? formData.gallery : existingConfig.gallery || [],
                    trainers: formData.trainers !== undefined ? formData.trainers : existingConfig.trainers || [],
                    equipment: formData.equipment !== undefined ? formData.equipment : existingConfig.equipment || [],
                    classes: formData.classes !== undefined ? formData.classes : existingConfig.classes || [],
                    faqs: formData.faqs !== undefined ? formData.faqs : existingConfig.faqs || [],
                    events: formData.events !== undefined ? formData.events : existingConfig.events || [],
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

        // 2. Refresh amenities (whenever the field was provided, including empty
        //    arrays so removing all amenities actually persists)
        if (formData.amenities !== undefined) {
            const { error: deleteError } = await supabase
                .from('gym_amenities')
                .delete()
                .eq('gym_id', gymId);
            if (deleteError) console.error('Error clearing amenities:', deleteError);

            if (formData.amenities.length > 0) {
                const { error: insertError } = await supabase.from('gym_amenities').insert(
                    formData.amenities.map((a: string) => ({
                        gym_id: gymId,
                        name: a
                    }))
                );
                if (insertError) {
                    console.error('Error saving amenities:', insertError);
                    return { data: gym, error: insertError };
                }
            }
            if (deleteError) return { data: gym, error: deleteError };
        }

        // 3. Refresh plans (whenever the field was provided, including empty
        //    arrays so removing all plans actually persists)
        if (formData.pricing !== undefined) {
            const { error: deleteError } = await supabase
                .from('gym_plans')
                .delete()
                .eq('gym_id', gymId);
            if (deleteError) console.error('Error clearing plans:', deleteError);

            if (formData.pricing.length > 0) {
                const plans = formData.pricing.map(p => ({
                    gym_id: gymId,
                    name: p.name,
                    price: parseFloat(String(p.price).replace('$', '')) || 0,
                    features: p.period || 'month'
                }));
                const { error: plansError } = await supabase.from('gym_plans').insert(plans);
                if (plansError) {
                    console.error('Error updating plans:', plansError);
                    return { data: gym, error: plansError };
                }
            }
            if (deleteError) return { data: gym, error: deleteError };
        }

        return { data: gym, error: null };
    },

    async submitReview(gymId: string, rating: number, content: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        // Upsert: one review per user per gym (re-submitting updates it).
        // gyms.rating is recalculated by the trg_recalc_gym_rating DB trigger,
        // so no client-side update is needed here.
        const { data: review, error } = await supabase
            .from('gym_reviews')
            .upsert(
                { gym_id: gymId, user_id: user.id, rating, content },
                { onConflict: 'gym_id,user_id' }
            )
            .select()
            .single();

        return { data: review, error };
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
        try {
            const { data: existing, error: fetchError } = await supabase
                .from('gyms')
                .select('config')
                .eq('id', gymId)
                .maybeSingle();

            if (fetchError) return { data: null, error: fetchError };

            const merged = { ...(existing?.config || {}), ...partial };
            const { data, error } = await supabase
                .from('gyms')
                .update({ config: merged })
                .eq('id', gymId)
                .select()
                .single();
            return { data, error };
        } catch (err: any) {
            return { data: null, error: err };
        }
    },

    // ========== FOLLOW METHODS ==========
    async followGym(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { error } = await supabase
            .from('gym_followers')
            .upsert({ gym_id: gymId, user_id: user.id });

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

    async getFollowerCount(gymId: string, signal?: AbortSignal) {
        const query = supabase
            .from('gym_followers')
            .select('*', { count: 'exact', head: true })
            .eq('gym_id', gymId);
        const { count, error } = await (signal ? query.abortSignal(signal) : query);

        return { count: count || 0, error };
    },

    // ========== MEMBERSHIP METHODS ==========
    async getActiveMemberCount(gymId: string, signal?: AbortSignal) {
        const query = supabase.from('gym_members')
            .select('id', { count: 'exact', head: true })
            .eq('gym_id', gymId)
            .eq('status', 'active')
            .eq('role', 'member');
        return signal ? query.abortSignal(signal) : query;
    },

    async requestToJoin(gymId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('gym_members')
            .upsert(
                { gym_id: gymId, user_id: user.id, status: 'pending', role: 'member' },
                { onConflict: 'gym_id,user_id' }
            )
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

    async getPendingRequestCount(gymId: string, signal?: AbortSignal) {
        const query = supabase.from('gym_members')
            .select('id', { count: 'exact', head: true })
            .eq('gym_id', gymId)
            .eq('status', 'pending');
        return signal ? query.abortSignal(signal) : query;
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
        const { data, error } = await supabase
            .from('gym_members')
            .delete()
            .eq('id', membershipId)
            .select('id')
            .maybeSingle();

        return { error: error ?? (data ? null : new Error('Membership could not be removed.')) };
    },

    // ========== OWNERSHIP CHECK ==========
    async isGymOwner(gymId: string, knownOwnerId?: string) {
        const { data: { session } } = await supabase.auth.getSession();
        const currentUserId = session?.user?.id;
        if (!currentUserId) return { isOwner: false };

        if (knownOwnerId !== undefined) {
            return { isOwner: knownOwnerId === currentUserId };
        }

        const { data } = await supabase
            .from('gyms')
            .select('owner_id')
            .eq('id', gymId)
            .single();

        return { isOwner: data?.owner_id === currentUserId };
    }
};
