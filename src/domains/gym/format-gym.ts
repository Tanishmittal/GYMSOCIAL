/**
 * Formats a raw gym record from Supabase (including joined plans/classes/amenities)
 * into the structure expected by the GymProfileContent component.
 */
export function formatGymDetail(dbGym: any) {
    if (!dbGym) return null;

    const config = dbGym.config || {};

    return {
        id: dbGym.id,
        name: dbGym.name,
        location: dbGym.address || config.location || 'Unknown Location',
        rating: dbGym.rating || 0,
        logoUrl: config.logoUrl || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200',
        headerUrl: dbGym.image_url || config.headerUrl || 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?q=80&w=1000',
        followers: config.followers || '0',
        classesCount: dbGym.classes?.length || 0,
        access: config.access || 'Member Access',
        about: dbGym.description || config.about || 'No description provided.',
        gallery: config.gallery || [],
        trainers: config.trainers || [],
        pricing: dbGym.plans?.map((p: any) => ({
            id: p.id,
            title: p.name,
            price: typeof p.price === 'number' ? `$${p.price}` : p.price,
            period: p.period || 'month',
            features: Array.isArray(p.features) ? p.features : (p.features?.split('\n') || []),
            isPopular: p.is_popular
        })) || [],
        classes: dbGym.classes?.map((c: any) => {
            const date = new Date(c.start_time);
            return {
                id: c.id,
                time: date.getHours() % 12 || 12,
                ampm: date.getHours() >= 12 ? 'PM' : 'AM',
                title: c.name,
                instructor: c.instructor?.full_name || 'Staff',
                duration: `${c.duration_minutes} min`
            };
        }) || [],
        amenities: dbGym.amenities?.map((a: any) => ({
            id: a.id,
            name: a.name,
            icon: a.icon || 'star'
        })) || [],
        equipment: config.equipment || [],
        events: config.events || [],
        reviews: dbGym.reviews || [],
        faqs: config.faqs || []
    };
}
