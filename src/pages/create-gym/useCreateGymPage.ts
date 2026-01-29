import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export type Step =
    | 'identity'
    | 'visuals'
    | 'details'
    | 'offerings'
    | 'people'
    | 'additional';

export const STEPS: Step[] = ['identity', 'visuals', 'details', 'offerings', 'people', 'additional'];
export const STEP_TITLES = {
    identity: 'Core Identity',
    visuals: 'Visuals',
    details: 'Details & Facilities',
    offerings: 'Offerings',
    people: 'People & Events',
    additional: 'Policies & FAQs',
};

export function useCreateGymPage() {
    const router = useRouter();
    const { id: editId } = useLocalSearchParams();
    const isEditMode = !!editId;

    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [isPreviewing, setIsPreviewing] = useState(false);
    const [isLoading, setIsLoading] = useState(isEditMode);

    const [formData, setFormData] = useState({
        // Step 1: Identity
        name: '',
        location: '',
        contactPhone: '',
        contactEmail: '',
        website: '',
        instagram: '',
        facebook: '',
        about: '',
        tags: '',
        access: '',
        hours: '',

        // Step 2: Visuals
        logoUrl: '',
        headerUrl: '',
        gallery: [] as string[],

        // Step 3: Details
        amenities: [] as string[],
        equipment: [] as string[],

        // Step 4: Offerings
        pricing: [] as string[],
        classes: [] as string[],

        // Step 5: People
        trainers: [] as string[],
        events: [] as string[],

        // Step 6: Additional
        policies: '',
        faqs: [] as string[],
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
                        tags: '',
                        access: config.access || '',
                        hours: config.access || '',
                        logoUrl: config.logoUrl || '',
                        headerUrl: data.image_url || '',
                        gallery: config.gallery || [],
                        amenities: data.amenities?.map((a: any) => a.name) || [],
                        equipment: config.equipment || [],
                        pricing: data.plans?.map((p: any) => `${p.name} - $${p.price} / ${p.period || 'month'}`) || [],
                        classes: data.classes?.map((c: any) => {
                            const date = new Date(c.start_time);
                            const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            return `${time} - ${c.name}`;
                        }) || [],
                        trainers: config.trainers || [],
                        events: config.events || [],
                        policies: '',
                        faqs: config.faqs || [],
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
                { text: "OK", onPress: () => router.push(`/gym/${result.data.id}`) }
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
            name: formData.name || 'Your Gym Name',
            location: formData.location || 'Location',
            about: formData.about || 'Gym description will appear here...',
            rating: 5.0,
            access: formData.hours || '24/7',
            followers: '0',
            classesCount: Array.isArray(formData.classes) ? formData.classes.length : 0,

            logoUrl: formData.logoUrl || 'https://via.placeholder.com/150',
            headerUrl: formData.headerUrl || 'https://via.placeholder.com/1000x400',
            gallery: Array.isArray(formData.gallery) && formData.gallery.length > 0 ? formData.gallery : [],

            pricing: (formData.pricing || []).map((p, i) => {
                const parts = p.split('-').map(s => s.trim());
                return {
                    id: i,
                    title: parts[0] || 'Plan Title',
                    price: parts[1] ? parts[1].split('/')[0].trim() : '$0',
                    period: parts[1] && parts[1].includes('/') ? parts[1].split('/')[1].trim() : 'month'
                };
            }),

            classes: (formData.classes || []).map((c, i) => {
                const parts = c.split('-').map(s => s.trim());
                return {
                    id: i,
                    time: parts[0] ? parts[0].split(' ')[0] : '00:00',
                    ampm: parts[0] && parts[0].includes('PM') ? 'PM' : 'AM',
                    title: parts[1] || 'Class Name',
                    instructor: 'Staff',
                    duration: '60 min'
                };
            }),

            amenities: (formData.amenities || []).map((a, i) => ({ id: i, name: a, icon: 'star' })),
            equipment: (formData.equipment || []).map((e, i) => ({ id: i, name: e, count: 'x1' })),

            trainers: (formData.trainers || []).map((t, i) => ({ id: i, name: t, avatar: 'https://i.pravatar.cc/150', specialty: 'Trainer' })),

            events: (formData.events || []).map((e, i) => ({ id: i, title: e, date: 'Upcoming', imageUrl: 'https://via.placeholder.com/600x400' })),

            reviews: [],
            faqs: (formData.faqs || []).map((f, i) => {
                const parts = f.split('?');
                return { id: i, question: parts[0] + '?', answer: parts[1] || '' };
            })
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
