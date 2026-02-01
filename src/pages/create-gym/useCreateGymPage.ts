import { supabase } from '@/services/client';
import { GymFormData } from '@/types';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export type Step =
    | 'info'
    | 'media'
    | 'facilities'
    | 'faq';

export const STEPS: Step[] = ['info', 'media', 'facilities', 'faq'];
export const STEP_TITLES = {
    info: 'Essentials & Team',
    media: 'Visuals',
    facilities: 'Facilities',
    faq: 'Access & FAQ',
};

export function useCreateGymPage() {
    const router = useRouter();
    const { id: editId } = useLocalSearchParams();
    const isEditMode = !!editId;

    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [isPreviewing, setIsPreviewing] = useState(false);
    const [isLoading, setIsLoading] = useState(isEditMode);
    const [userProfile, setUserProfile] = useState<{ name: string; id: string } | null>(null);

    useEffect(() => {
        const fetchUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).single();
                setUserProfile({ id: user.id, name: profile?.full_name || user.email?.split('@')[0] || 'Me' });
            }
        };
        fetchUser();
    }, []);

    const [formData, setFormData] = useState<GymFormData>({
        // Step 1: Identity
        name: '',
        location: '',
        contactPhone: '',
        contactEmail: '',
        website: '',
        instagram: '',
        facebook: '',
        about: '',
        hours: '',

        // Step 2: Visuals
        logoUrl: '',
        headerUrl: '',
        gallery: [],

        // Step 3: Details
        amenities: [],
        equipment: [],

        // Step 4: Offerings
        pricing: [],
        classes: [],

        // Step 5: People
        trainers: [],
        events: [],

        // Step 6: Additional
        faqs: [],
    });

    useEffect(() => {
        if (isEditMode) {
            const loadEditData = async () => {
                const { GymService } = await import('@/services/gym.service');
                const { data, error } = await GymService.getGym(editId as string);

                if (!error && data) {
                    const config = data.config || {};
                    setFormData({
                        name: data.name || '',
                        location: data.address || '',
                        contactPhone: config.contact?.phone || '',
                        contactEmail: config.contact?.email || '',
                        website: config.contact?.website || '',
                        instagram: config.contact?.instagram || '',
                        facebook: config.contact?.facebook || '',
                        about: data.description || '',
                        hours: config.access || '',
                        logoUrl: config.logoUrl || '',
                        headerUrl: data.image_url || '',
                        gallery: config.gallery || [],
                        amenities: data.amenities?.map((a: any) => a.name) || [],
                        equipment: config.equipment || [],
                        pricing: data.plans?.map((p: any) => ({
                            name: p.name,
                            price: String(p.price),
                            period: p.features || 'month'
                        })) || [],
                        classes: data.classes?.map((c: any) => {
                            const date = new Date(c.start_time);
                            const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            return `${time} - ${c.name}`;
                        }) || [],
                        trainers: config.trainers || [],
                        events: config.events || [],
                        faqs: Array.isArray(config.faqs) ? config.faqs.map((f: any) => {
                            if (typeof f === 'string') {
                                const parts = f.split('?');
                                return { question: parts[0] + '?', answer: parts[1]?.trim() || '' };
                            }
                            return f;
                        }) : [],
                    });
                }
                setIsLoading(false);
            };
            loadEditData();
        }
    }, [editId]);

    const currentStep = STEPS[currentStepIndex];
    const isLastStep = currentStepIndex === STEPS.length - 1;

    const handleNext = () => {
        if (currentStepIndex < STEPS.length - 1) {
            setCurrentStepIndex(prev => prev + 1);
        } else {
            setIsPreviewing(true);
        }
    };

    const handleBack = () => {
        if (isPreviewing) {
            setIsPreviewing(false);
            return;
        }

        if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
        } else {
            router.back();
        }
    };

    const handleSubmit = async () => {
        try {
            const { GymService } = await import('@/services/gym.service');
            let result;

            if (isEditMode) {
                result = await GymService.updateGym(editId as string, formData);
            } else {
                result = await GymService.createGym(formData);
            }

            if (result.error) throw result.error;

            Alert.alert("Success", isEditMode ? "Gym Profile Updated!" : "Gym Profile Published!", [
                { text: "OK", onPress: () => router.replace(`/gym/${result.data.id}`) }
            ]);
        } catch (err: any) {
            console.error('Error publishing gym:', err);
            Alert.alert("Error", err.message || "Failed to save gym profile");
        }
    };

    const updateField = (field: string, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const toggleSelection = (field: 'amenities' | 'equipment', item: string) => {
        setFormData(prev => {
            const current = prev[field];
            const exists = current.includes(item);
            if (exists) {
                return { ...prev, [field]: current.filter(i => i !== item) };
            } else {
                return { ...prev, [field]: [...current, item] };
            }
        });
    };

    const getPreviewData = () => {
        return {
            id: editId as string || 'preview-id',
            name: formData.name || 'Your Gym Name',
            location: formData.location || 'Location',
            about: formData.about || 'Gym description will appear here...',
            rating: 5.0,
            access: formData.hours || '24/7',
            followers: '0',
            classesCount: Array.isArray(formData.classes) ? formData.classes.length : 0,
            owner: userProfile ? { id: userProfile.id, name: userProfile.name } : undefined,

            logoUrl: formData.logoUrl || 'https://via.placeholder.com/150',
            headerUrl: formData.headerUrl || 'https://via.placeholder.com/1000x400',
            gallery: Array.isArray(formData.gallery) && formData.gallery.length > 0 ? formData.gallery : [],

            pricing: (formData.pricing || []).map((p, i) => ({
                id: `p-${i}`,
                title: p.name,
                price: p.price.startsWith('$') ? p.price : `$${p.price}`,
                period: p.period,
                features: [],
                isPopular: false
            })),

            classes: (formData.classes || []).map((c, i) => {
                const parts = c.split('-').map(s => s.trim());
                return {
                    id: `c-${i}`,
                    time: parts[0] ? parts[0].split(' ')[0] : '00:00',
                    ampm: parts[0] && (parts[0].includes('PM') || parts[0].includes('pm')) ? 'PM' : 'AM',
                    title: parts[1] || 'Class Name',
                    instructor: 'Staff',
                    duration: '60 min'
                };
            }),

            amenities: (formData.amenities || []).map((a, i) => ({ id: `a-${i}`, name: a, icon: 'star' })),
            equipment: (formData.equipment || []).map((e, i) => ({ id: `e-${i}`, name: e, count: 'x1' })),

            trainers: (formData.trainers || []).map((t, i) => ({ id: i, name: t, avatar: 'https://i.pravatar.cc/150', specialty: 'Trainer' })),
            members: [],
            events: (formData.events || []).map((e, i) => {
                const parts = e.split('-');
                return {
                    id: `ev-${i}`,
                    title: parts[0]?.trim() || e,
                    date: parts[1]?.trim() || 'Upcoming',
                    imageUrl: 'https://via.placeholder.com/600x400'
                };
            }),

            reviews: [],
            faqs: (formData.faqs || []).map((f, i) => ({
                id: `f-${i}`,
                question: f.question,
                answer: f.answer
            })),
            contact: {
                phone: formData.contactPhone,
                email: formData.contactEmail,
                website: formData.website,
                instagram: formData.instagram,
                facebook: formData.facebook
            }
        };
    };

    return {
        currentStepIndex,
        isPreviewing,
        setIsPreviewing,
        formData,
        currentStep,
        isLastStep,
        handleNext,
        handleBack,
        handleSubmit,
        updateField,
        toggleSelection,
        getPreviewData,
        isEditMode,
        isLoading,
    };
}
