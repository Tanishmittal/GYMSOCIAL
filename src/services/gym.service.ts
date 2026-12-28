import { validatePlan } from '@/domains/gym/plan-validation';
import {
    GymFormData,
    GymMembership,
    GymMembershipPayment,
    GymMembershipTerm,
    GymPlanSummary,
    MembershipStatus,
    PaymentMethod,
} from '@/types';
import { getEffectiveMembershipStatus, getMembershipBalance } from '@/utils/membership';
import { isShortMapUrl, parseMapCoords, type Coords } from '@/utils/map-coords';
import { supabase } from './client';

async function resolveGymCoords(mapUrl?: string | null): Promise<Coords | null> {
    const trimmed = mapUrl?.trim();
    if (!trimmed) return null;

    const direct = parseMapCoords(trimmed);
    if (direct) return direct;

    if (!isShortMapUrl(trimmed)) return null;

    try {
        const { data, error } = await supabase.functions.invoke('resolve-map-link', {
            body: { url: trimmed },
        });
        if (error || !data) return null;
        if (typeof data.lat === 'number' && typeof data.lng === 'number') {
            return { lat: data.lat, lng: data.lng };
        }
        return null;
    } catch {
        return null;
    }
}

const MEMBERSHIP_TERMS_SELECT = 'terms:gym_membership_terms(*), calendar:gyms(membership_timezone)';
const MEMBERSHIP_DETAILS_SELECT = 'details:gym_membership_details(payment_status, payment_method, amount_paid, billed_amount, last_paid_at)';
const OWNER_MEMBERSHIP_SELECT = `*, ${MEMBERSHIP_TERMS_SELECT}, details:gym_membership_details(payment_status, payment_method, amount_paid, billed_amount, last_paid_at), owner_note:gym_membership_notes(notes), user:profiles(id, full_name, username, avatar_url, is_verified)`;

function flattenMembership(row: any): GymMembership {
    const rawDetails = Array.isArray(row?.details) ? row.details[0] : row?.details;
    const { details: _ignored, owner_note: ownerNote, terms = [], calendar, ...rest } = row || {};
    const rawOwnerNote = Array.isArray(ownerNote) ? ownerNote[0] : ownerNote;
    const membership: GymMembership = {
        ...rest,
        payment_status: rawDetails?.payment_status ?? null,
        payment_method: rawDetails?.payment_method ?? null,
        amount_paid: rawDetails?.amount_paid ?? 0,
        last_paid_at: rawDetails?.last_paid_at ?? null,
        billed_amount: rawDetails?.billed_amount ?? null,
        owner_notes: rawOwnerNote?.notes ?? null,
        membership_timezone: calendar?.membership_timezone ?? 'Asia/Kolkata',
    };
    const now = Date.now();
    const start = membership.start_date ? Date.parse(membership.start_date) : -Infinity;
    const visibleTerms = (terms as GymMembershipTerm[])
        .filter(term => !term.cancelled_at)
        .sort((a, b) => Date.parse(b.start_date) - Date.parse(a.start_date));
    const cycle = visibleTerms.filter(term => Date.parse(term.start_date) >= start);
    const canShowTerm = membership.status === 'active' || membership.status === 'paused' || membership.status === 'expired';
    const current = canShowTerm ? cycle.find(term => Date.parse(term.start_date) <= now) : undefined;
    const upcoming = canShowTerm && membership.status !== 'expired'
        ? cycle.find(term => Date.parse(term.start_date) > now) : undefined;
    const earlierTerms = visibleTerms.filter(term => term.id !== current?.id && term.id !== upcoming?.id);
    const termContext = { current_term: current, upcoming_term: upcoming, earlier_terms: earlierTerms };
    if (!current) return { ...membership, ...termContext };

    return {
        ...membership,
        ...termContext,
        earlier_base_balance: {
            amount: getMembershipBalance(membership),
            currency: membership.plan_currency || '$',
            planName: membership.plan_name,
            startDate: membership.start_date,
        },
        plan_id: current.plan_id,
        plan_name: current.plan_name,
        plan_price: current.price,
        plan_currency: current.currency,
        plan_period: current.period,
        start_date: current.start_date,
        end_date: current.end_date,
        billed_amount: current.price,
        amount_paid: current.amount_paid,
        payment_status: current.amount_paid >= current.price ? 'paid' : current.amount_paid > 0 ? 'partial' : 'unpaid',
    };
}

export const GymService = {
    async getOwnerProfile(ownerId: string) {
        const { data, error } = await supabase.from('profiles')
            .select('full_name, username, avatar_url').eq('id', ownerId).maybeSingle();
        if (error) throw error;
        return data;
    },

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
    async getNearbyGymsForLocation(lat: number, lng: number, limit = 8) {
        const { data, error } = await supabase.rpc('nearby_gyms', {
            p_lat: lat, p_lng: lng, p_limit: limit,
        });
        if (error) return this.getNearbyGyms(limit);
        return { data: data || [], error: null };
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
            .select('id, name, image_url, address, map_url, config')
            .eq('owner_id', ownerId)
            .order('created_at', { ascending: false })
            .abortSignal(signal);
    },

    async createGym(formData: GymFormData) {
        // Get current user for owner_id
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        for (const plan of formData.pricing ?? []) {
            const { error } = validatePlan(plan.name, String(plan.price));
            if (error) return { error: new Error(error) };
        }

        const trimmedMapUrl = formData.mapUrl?.trim() || null;
        const resolvedCoords =
            formData.latitude != null && formData.longitude != null
                ? { lat: formData.latitude, lng: formData.longitude }
                : await resolveGymCoords(trimmedMapUrl);

        // One transaction. Never publish a partial gym or discard its draft on failure.
        const { data, error } = await supabase.rpc('publish_gym', {
            p_gym: {
                name: formData.name,
                description: formData.about,
                address: formData.location,
                map_url: trimmedMapUrl,
                latitude: resolvedCoords?.lat ?? null,
                longitude: resolvedCoords?.lng ?? null,
                image_url: formData.headerUrl,
                membership_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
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
            },
            p_amenities: formData.amenities ?? [],
            p_plans: (formData.pricing ?? []).map(p => ({
                name: p.name.trim(),
                price: Number(p.price),
                features: { currency: p.currency || '$', period: p.period || 'month', features: p.features || [] },
            })),
        });
        if (error || !data) return { error: error ?? new Error('Gym publication was not confirmed.') };
        return { data, error: null };
    },

    async updateGym(gymId: string, formData: Omit<GymFormData, 'pricing'>) {
        // Fetch existing gym data to preserve config metadata (e.g. followers count)
        const { data: existingGym } = await supabase
            .from('gyms')
            .select('config, map_url')
            .eq('id', gymId)
            .maybeSingle();

        const existingConfig = existingGym?.config || {};
        let coordUpdate: { latitude?: number | null; longitude?: number | null } = {};
        if (formData.latitude !== undefined && formData.longitude !== undefined) {
            coordUpdate = { latitude: formData.latitude, longitude: formData.longitude };
        } else if (formData.mapUrl !== undefined) {
            const trimmedMapUrl = formData.mapUrl.trim();
            if (trimmedMapUrl !== (existingGym?.map_url || '')) {
                const resolvedCoords = await resolveGymCoords(trimmedMapUrl);
                coordUpdate = {
                    latitude: resolvedCoords?.lat ?? null,
                    longitude: resolvedCoords?.lng ?? null,
                };
            }
        }

        // 1. Update gyms core table
        const { data: gym, error: gymError } = await supabase
            .from('gyms')
            .update({
                name: formData.name,
                description: formData.about,
                address: formData.location,
                ...(formData.mapUrl !== undefined ? { map_url: formData.mapUrl.trim() || null } : {}),
                ...coordUpdate,
                image_url: formData.headerUrl,
                membership_timezone: formData.membershipTimezone?.trim() || undefined,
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

        return { data: gym, error: null, mapLocationUnresolved: !!formData.mapUrl?.trim() && coordUpdate.latitude === null };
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
        const { error } = await supabase.from('gym_plans').delete().eq('id', planId).select('id').single();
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
            .upsert({ gym_id: gymId, user_id: user.id }, { onConflict: 'gym_id,user_id', ignoreDuplicates: true });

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
        if (!user) return { isFollowing: false, error: null };

        const { data, error } = await supabase
            .from('gym_followers')
            .select('gym_id')
            .eq('gym_id', gymId)
            .eq('user_id', user.id)
            .maybeSingle();

        return { isFollowing: !!data, error };
    },

    async getFollowerCount(gymId: string, signal?: AbortSignal) {
        const query = supabase
            .from('gym_followers')
            .select('*', { count: 'exact', head: true })
            .eq('gym_id', gymId);
        const { count, error } = await (signal ? query.abortSignal(signal) : query);

        return { count: count || 0, error };
    },

    async getFollowers(gymId: string) {
        const { data, error } = await supabase
            .from('gym_followers')
            .select('user_id, created_at, user:profiles(id, full_name, username, avatar_url, is_verified)')
            .eq('gym_id', gymId)
            .order('created_at', { ascending: false });

        return { data: data || [], error };
    },

    async getFollowedGyms(userId?: string) {
        let targetUserId = userId;
        if (!targetUserId) {
            const { data: { user } } = await supabase.auth.getUser();
            targetUserId = user?.id;
        }
        if (!targetUserId) return { data: [], error: null };

        const { data, error } = await supabase
            .from('gym_followers')
            .select('gym_id, created_at, gym:gyms(id, name, address, image_url, config)')
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: false });

        const gyms = (data || [])
            .map((row: any) => row.gym)
            .filter((g: any) => !!g?.id)
            .map((g: any) => ({ id: g.id, name: g.name, location: g.address, image_url: g.config?.logoUrl || g.image_url }));

        return { data: gyms, error };
    },

    // Subscription methods are intentionally retained for a future release. See docs/gym-subscriptions.md.
    async getActiveMemberCount(gymId: string, signal?: AbortSignal) {
        const query = supabase.rpc('get_gym_active_member_count', { p_gym_id: gymId });
        const { data, error } = await (signal ? query.abortSignal(signal) : query);
        return { count: typeof data === 'number' ? data : 0, error };
    },

    async requestToJoin(gymId: string, plan?: GymPlanSummary) {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return { error: new Error('User not authenticated') };

            if (plan && !plan.id?.match(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i)) {
                return { error: new Error('Choose a current plan from the gym’s Plans tab.') };
            }

            const payload = {
                gym_id: gymId,
                user_id: user.id,
                status: 'pending',
                plan_id: plan?.id ?? null,
                // The trigger checks what the member saw, then stores the catalog values.
                plan_price: plan?.price ?? null,
                plan_currency: plan?.currency ?? '$',
                plan_period: plan?.period ?? 'month',
            };

            const { data, error } = await supabase
                .from('gym_members')
                .upsert(payload, { onConflict: 'gym_id,user_id' })
                .select()
                .single();

            return { data, error };
        } catch (error) {
            return { data: null, error: error instanceof Error ? error : new Error('Failed to request membership') };
        }
    },

    async getMembershipStatus(gymId: string) {
        const { data: { session }, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        const user = session?.user;
        if (!user) return { status: null, membership: null };

        const { data, error } = await supabase
            .from('gym_members')
            .select(`*, ${MEMBERSHIP_TERMS_SELECT}, ${MEMBERSHIP_DETAILS_SELECT}`)
            .eq('gym_id', gymId)
            .eq('user_id', user.id)
            .maybeSingle();

        if (error) throw error;
        const member = data ? flattenMembership(data) : null;
        return {
            status: member ? getEffectiveMembershipStatus(member) : null,
            role: member?.role || null,
            planName: member?.plan_name || null,
            endDate: member?.end_date || null,
            membership: member,
        };
    },

    async leaveGym(gymId: string, expectedStatus: MembershipStatus) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('gym_members')
            .update({ status: 'cancelled' })
            .eq('gym_id', gymId)
            .eq('user_id', user.id)
            .eq('status', expectedStatus)
            .select('id')
            .maybeSingle();

        return { error: error ?? (data ? null : new Error('Membership status changed. Refresh and try again.')) };
    },

    async getMyMemberships(gymId?: string): Promise<{ data: GymMembership[]; error: unknown }> {
        try {
            const { data: { session }, error: authError } = await supabase.auth.getSession();
            if (authError) throw authError;
            const user = session?.user;
            if (!user) return { data: [], error: new Error('User not authenticated') };

            const query = supabase
                .from('gym_members')
                .select(
                    `*, ${MEMBERSHIP_TERMS_SELECT}, ${MEMBERSHIP_DETAILS_SELECT}, gym:gyms(id, name, address, image_url, config)`
                )
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });
            const { data, error } = await (gymId ? query.eq('gym_id', gymId) : query);

            return { data: (data || []).map(flattenMembership), error };
        } catch (error) {
            return { data: [], error };
        }
    },

    async getGymMembers(gymId: string, includeAllStatuses = false) {
        try {
            if (includeAllStatuses) {
                const { data, error } = await supabase
                    .from('gym_members')
                    .select(OWNER_MEMBERSHIP_SELECT)
                    .eq('gym_id', gymId)
                    .neq('status', 'pending')
                    .order('created_at', { ascending: false });

                return { data: (data || []).map(flattenMembership), error };
            }

            const { data, error } = await supabase.rpc('get_gym_active_roster', { p_gym_id: gymId });
            return {
                data: (data ?? []).map((row: { id: string; user_id: string; full_name: string; username: string; avatar_url: string; is_verified: boolean }) => ({
                    id: row.id,
                    gym_id: gymId,
                    user_id: row.user_id,
                    role: 'member',
                    status: 'active',
                    created_at: '',
                    user: { id: row.user_id, full_name: row.full_name, username: row.username, avatar_url: row.avatar_url, is_verified: row.is_verified },
                } satisfies GymMembership)),
                error,
            };
        } catch (error) {
            return { data: [] as GymMembership[], error };
        }
    },

    async getPendingRequests(gymId: string) {
        const { data, error } = await supabase
            .from('gym_members')
            .select('*, user:profiles(id, full_name, username, avatar_url, is_verified)')
            .eq('gym_id', gymId)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        return { data: (data as GymMembership[]) || [], error };
    },

    async getPendingRequestCount(gymId: string, signal?: AbortSignal) {
        const query = supabase.from('gym_members')
            .select('id', { count: 'exact', head: true })
            .eq('gym_id', gymId)
            .eq('status', 'pending');
        return signal ? query.abortSignal(signal) : query;
    },

    async approveMember(membershipId: string) {
        const { data, error } = await supabase
            .from('gym_members')
            .update({ status: 'active' })
            .eq('id', membershipId)
            .eq('status', 'pending')
            .select('id')
            .maybeSingle();
        return { error: error ?? (data ? null : new Error('This request is no longer pending.')) };
    },

    async addMemberManually(
        gymId: string,
        userId: string,
        payload: {
            plan?: GymPlanSummary;
            paymentMethod?: PaymentMethod;
            amount?: number;
            notes?: string;
        }
    ) {
        if (payload.plan && !payload.plan.id?.match(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i)) {
            return { error: new Error('Choose a current plan from the gym’s Plans tab.') };
        }

        const { error } = await supabase.rpc('enroll_gym_member', {
            p_gym_id: gymId,
            p_user_id: userId,
            p_plan_id: payload.plan?.id ?? null,
            p_amount: payload.amount ?? 0,
            p_payment_method: payload.paymentMethod || 'cash',
            p_notes: payload.notes?.trim() || null,
        });
        return { error };
    },

    async updateMembership(
        membershipId: string,
        updates: Pick<GymMembership, 'status'>
    ) {
        const { data, error } = await supabase
            .from('gym_members')
            .update(updates)
            .eq('id', membershipId)
            .select(OWNER_MEMBERSHIP_SELECT)
            .single();
        return { data: data ? flattenMembership(data) : null, error };
    },

    async scheduleMembership(membershipId: string, planId: string | null, expected?: GymMembershipTerm) {
        const { data, error } = await supabase.rpc('schedule_gym_membership_term', {
            p_membership_id: membershipId,
            p_plan_id: planId,
            p_preview: !expected,
            p_expected: expected ?? null,
        });
        return { data: (Array.isArray(data) ? data[0] : data) as GymMembershipTerm | null, error };
    },

    async getManagedMembership(membershipId: string) {
        const { data, error } = await supabase.from('gym_members')
            .select(OWNER_MEMBERSHIP_SELECT).eq('id', membershipId).single();
        return { data: data ? flattenMembership(data) : null, error };
    },

    async recordPayment(
        membershipId: string,
        payment: {
            amount: number; paymentMethod: PaymentMethod; notes?: string; requestKey: string;
            termId: string | null; expectedBalance: number; currency: string;
        }
    ) {
        const { error } = await supabase.rpc('record_gym_payment', {
            p_membership_id: membershipId,
            p_term_id: payment.termId,
            p_expected_balance: payment.expectedBalance,
            p_currency: payment.currency,
            p_amount: payment.amount,
            p_payment_method: payment.paymentMethod,
            p_notes: payment.notes?.trim() || null,
            p_request_key: payment.requestKey,
        });
        return { error };
    },

    async getMembershipPayments(
        membershipId: string,
        gymId?: string,
        userId?: string
    ): Promise<{ data: GymMembershipPayment[]; error: unknown }> {
        try {
            let query = supabase
                .from('gym_membership_payments')
                .select('*, owner_note:gym_membership_payment_notes(notes)')
                .order('paid_at', { ascending: false });

            if (gymId && userId) {
                query = query.eq('gym_id', gymId).eq('user_id', userId);
            } else {
                query = query.eq('membership_id', membershipId);
            }

            const { data, error } = await query;
            return {
                data: (data || []).map(({ owner_note, ...payment }) => {
                    const note = Array.isArray(owner_note) ? owner_note[0] : owner_note;
                    return { ...payment, notes: note?.notes ?? null } as GymMembershipPayment;
                }),
                error,
            };
        } catch (error) {
            return { data: [], error };
        }
    },

    async searchUsersForMembership(query: string) {
        try {
            const trimmed = query.trim();
            if (!trimmed) return { data: [], error: null };

            const { data, error } = await supabase
                .from('profiles')
                .select('id, full_name, username, avatar_url, is_verified')
                .or(`full_name.ilike.%${trimmed}%,username.ilike.%${trimmed}%`)
                .limit(15);

            return { data: data || [], error };
        } catch (error) {
            return { data: [], error };
        }
    },

    async rejectMember(membershipId: string) {
        const { data, error } = await supabase.from('gym_members')
            .update({ status: 'rejected' })
            .eq('id', membershipId).eq('status', 'pending').select('id').maybeSingle();
        return { error: error ?? (data ? null : new Error('This request is no longer pending.')) };
    },

    async removeMember(membershipId: string) {
        const { data, error } = await supabase
            .from('gym_members')
            .update({ status: 'cancelled' })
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
