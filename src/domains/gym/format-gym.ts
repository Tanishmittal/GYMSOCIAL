/**
 * Formats a raw gym record from Supabase (including joined plans/classes/amenities)
 * into the structure expected by the GymProfileContent component.
 */
export function formatGymDetail(dbGym: any) {
    if (!dbGym) return null;

    const config = dbGym.config || {};

    // Helper: Parse Pricing (Priority: Joined Table -> Config Strings)
    const formatPricing = () => {
        if (dbGym.plans && dbGym.plans.length > 0) {
            return dbGym.plans.map((p: any) => {
                let period = 'month';
                let currency = '$';
                let features: string[] = [];

                if (p.features) {
                    try {
                        const parsed = JSON.parse(p.features);
                        if (Array.isArray(parsed)) {
                            features = parsed;
                        } else if (typeof parsed === 'object' && parsed !== null) {
                            period = parsed.period || 'month';
                            currency = parsed.currency || '$';
                            features = Array.isArray(parsed.features) ? parsed.features : [];
                        } else if (typeof parsed === 'string') {
                            period = parsed;
                        }
                    } catch {
                        if (p.features.includes('\n') || p.features.includes(',')) {
                            features = p.features.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean);
                        } else {
                            period = p.features;
                        }
                    }
                }

                // Check if price already has a currency symbol
                const rawPriceStr = String(p.price ?? '0');
                const matchedCurrency = rawPriceStr.match(/^[^\d\s]+/);
                if (matchedCurrency && matchedCurrency[0]) {
                    currency = matchedCurrency[0];
                }
                const numPart = rawPriceStr.replace(/^[^\d.]+/, '');
                const formattedPrice = `${currency}${numPart}`;

                return {
                    id: p.id,
                    title: p.name,
                    price: formattedPrice,
                    currency: currency,
                    period: period,
                    features: features,
                    isPopular: p.is_popular
                };
            });
        }
        return (config.pricing || []).map((p: string, i: number) => {
            const parts = p.split('-').map(s => s.trim());
            const priceParts = parts[1] ? parts[1].split('/') : ['0', 'month'];
            return {
                id: `plan-${i}`,
                title: parts[0] || 'Plan',
                price: priceParts[0].trim(),
                period: priceParts[1]?.trim() || 'month',
                features: [],
                isPopular: false
            };
        });
    };

    // Helper: Parse Classes (Priority: Joined Table -> Config Strings)
    const formatClasses = () => {
        if (dbGym.classes && dbGym.classes.length > 0) {
            return dbGym.classes.map((c: any) => {
                const date = new Date(c.start_time);
                return {
                    id: c.id,
                    time: date.getHours() % 12 || 12,
                    ampm: date.getHours() >= 12 ? 'PM' : 'AM',
                    title: c.name,
                    instructor: c.instructor?.full_name || 'Staff',
                    duration: `${c.duration_minutes} min`
                };
            });
        }
        return (config.classes || []).map((c: string, i: number) => {
            const parts = c.split('-').map(s => s.trim());
            const timeParts = parts[0] ? parts[0].split(' ') : ['12:00', 'PM'];
            return {
                id: `class-${i}`,
                time: timeParts[0] || '12:00',
                ampm: timeParts[1] || 'PM',
                title: parts[1] || 'Class',
                instructor: 'Staff',
                duration: '60 min'
            };
        });
    };

    // Helper: Parse Events (Config Strings -> Objects)
    const formatEvents = () => {
        return (config.events || []).map((e: string | any, i: number) => {
            if (typeof e !== 'string') return e;
            const parts = e.split('-').map(s => s.trim());
            return {
                id: `event-${i}`,
                title: parts[0] || 'Event',
                date: parts[1] || 'Upcoming',
                imageUrl: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?q=80&w=500'
            };
        });
    };

    // Helper: Parse FAQs (Config Strings -> Objects)
    const formatFaqs = () => {
        return (config.faqs || []).map((f: string | any, i: number) => {
            if (typeof f !== 'string') return f;
            const parts = f.split('?');
            return {
                id: `faq-${i}`,
                question: parts[0] + '?',
                answer: parts[1]?.trim() || ''
            };
        });
    };

    const classesList = formatClasses();

    const formattedReviews = (dbGym.reviews || []).map((r: any) => ({
        id: r.id,
        userName: r.user?.full_name || 'Social Athlete',
        userAvatar: r.user?.avatar_url || 'https://i.pravatar.cc/150?u=' + r.user_id,
        rating: r.rating,
        comment: r.content,
        date: new Date(r.created_at).toLocaleDateString()
    }));

    const avgRating = formattedReviews.length > 0
        ? Number((formattedReviews.reduce((acc: number, r: any) => acc + r.rating, 0) / formattedReviews.length).toFixed(1))
        : dbGym.rating || 0;

    return {
        id: dbGym.id,
        ownerId: dbGym.owner_id,
        isOwner: Boolean(dbGym.isOwner),
        name: dbGym.name,
        location: dbGym.address || config.location || 'Unknown Location',
        mapUrl: dbGym.map_url || '',
        latitude: typeof dbGym.latitude === 'number' ? dbGym.latitude : null,
        longitude: typeof dbGym.longitude === 'number' ? dbGym.longitude : null,
        rating: avgRating,
        logoUrl: config.logoUrl || '',
        headerUrl: dbGym.image_url || config.headerUrl || '',
        followers: config.followers || '0',
        classesCount: classesList.length,
        access: config.access || 'Member Access',
        about: dbGym.description || config.about || '',
        gallery: config.gallery || [],
        trainers: config.trainers || [],
        pricing: formatPricing(),
        classes: classesList,
        amenities: dbGym.amenities?.map((a: any) => ({
            id: a.id,
            name: a.name,
            icon: a.icon || 'star'
        })) || [],
        equipment: config.equipment || [],
        events: formatEvents(),
        reviews: formattedReviews,
        faqs: formatFaqs(),
        contact: config.contact || {},
        isVerified: dbGym.is_verified === true,
    };
}
