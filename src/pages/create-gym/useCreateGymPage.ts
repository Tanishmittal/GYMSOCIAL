import { supabase } from '@/services/client';
import { GymFormData, GymProfile } from '@/types';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';

export type Step = 'info' | 'media';

export const STEPS: Step[] = ['info', 'media'];
export const STEP_TITLES = {
    info: 'Essentials',
    media: 'Visuals',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CLEAN_REGEX = /[\s\(\)\-\+\.]/g;

export function useCreateGymPage() {
    const router = useRouter();

    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [isPreviewing, setIsPreviewing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [userProfile, setUserProfile] = useState<{ name: string; id: string } | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});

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
        name: '',
        location: '',
        contactPhone: '',
        contactEmail: '',
        website: '',
        instagram: '',
        facebook: '',
        about: '',
        hours: '',
        logoUrl: '',
        headerUrl: '',
        gallery: [],
        amenities: [],
        equipment: [],
        pricing: [],
        classes: [],
        trainers: [],
        events: [],
        faqs: [],
    });

    const currentStep = STEPS[currentStepIndex];
    const isLastStep = currentStepIndex === STEPS.length - 1;

    const validateStep = (step: Step): boolean => {
        const newErrors: Record<string, string> = {};

        if (step === 'info') {
            const trimmedName = formData.name?.trim() || '';
            if (!trimmedName) {
                newErrors.name = 'Gym name is required';
            } else if (trimmedName.length < 2) {
                newErrors.name = 'Gym name must be at least 2 characters';
            }

            const trimmedLocation = formData.location?.trim() || '';
            if (!trimmedLocation) {
                newErrors.location = 'Location / Address is required';
            } else if (trimmedLocation.length < 3) {
                newErrors.location = 'Please provide a valid location';
            }

            if (formData.contactEmail && formData.contactEmail.trim()) {
                if (!EMAIL_REGEX.test(formData.contactEmail.trim())) {
                    newErrors.contactEmail = 'Please enter a valid email address';
                }
            }

            if (formData.contactPhone && formData.contactPhone.trim()) {
                const digits = formData.contactPhone.replace(PHONE_CLEAN_REGEX, '');
                if (digits.length < 7) {
                    newErrors.contactPhone = 'Please enter a valid phone number (at least 7 digits)';
                }
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const updateField = (field: keyof GymFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const toggleSelection = (field: 'amenities' | 'equipment', item: string) => {
        setFormData(prev => {
            const current = (prev[field] as string[]) || [];
            const updated = current.includes(item)
                ? current.filter(i => i !== item)
                : [...current, item];
            return { ...prev, [field]: updated };
        });
    };

    const handleNext = () => {
        if (!validateStep(currentStep)) return;

        if (currentStepIndex < STEPS.length - 1) {
            setCurrentStepIndex(prev => prev + 1);
        } else {
            setIsPreviewing(true);
        }
    };

    const handleBack = () => {
        if (isPreviewing) {
            setIsPreviewing(false);
        } else if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
        } else {
            router.back();
        }
    };

    const handleSubmit = async () => {
        if (!validateStep('info')) {
            setCurrentStepIndex(0);
            setIsPreviewing(false);
            return;
        }

        try {
            setIsLoading(true);
            const { GymService } = await import('@/services/gym.service');
            const { StorageService } = await import('@/services/storage.service');

            const uploadIfLocal = async (uri: string, type: 'logos' | 'covers' | 'gallery'): Promise<string> => {
                if (!uri) return '';
                if (uri.startsWith('http://') || uri.startsWith('https://')) return uri;

                const { data, error } = await StorageService.uploadImage('gyms', type, uri);
                if (error) throw new Error(`Failed to upload ${type}: ${error.message}`);
                return data || '';
            };

            const [logoUrl, headerUrl, gallery] = await Promise.all([
                uploadIfLocal(formData.logoUrl, 'logos'),
                uploadIfLocal(formData.headerUrl, 'covers'),
                Promise.all((formData.gallery || []).map(uri => uploadIfLocal(uri, 'gallery'))),
            ]);

            const finalData = {
                ...formData,
                name: formData.name.trim(),
                location: formData.location.trim(),
                contactEmail: formData.contactEmail?.trim() || '',
                contactPhone: formData.contactPhone?.trim() || '',
                logoUrl,
                headerUrl,
                gallery,
            };

            const result = await GymService.createGym(finalData);
            if (result.error) throw result.error;

            if (Platform.OS === 'web') {
                window.alert('Gym Profile Published!');
                router.replace('/my-gyms');
            } else {
                Alert.alert('Success', 'Gym Profile Published!', [
                    { text: 'OK', onPress: () => router.replace('/my-gyms') },
                ]);
            }
        } catch (err: any) {
            console.error('Error publishing gym:', err);
            Alert.alert('Error', err.message || 'Failed to save gym profile');
        } finally {
            setIsLoading(false);
        }
    };

    const getPreviewData = (): GymProfile => {
        return {
            id: 'preview-id',
            name: formData.name || 'Your Gym Name',
            location: formData.location || 'Location Address',
            rating: 5.0,
            imageUrl: formData.headerUrl || '',
            headerUrl: formData.headerUrl || '',
            logoUrl: formData.logoUrl || '',
            distance: '0 mi',
            tags: ['Gym'],
            followers: '0',
            classesCount: 0,
            access: formData.hours || 'Standard Hours',
            about: formData.about || 'Gym overview and mission statement.',
            gallery: formData.gallery || [],
            pricing: (formData.pricing || []).map((p, i) => ({
                id: String(i + 1),
                title: p.name,
                price: p.price.startsWith('$') ? p.price : `$${p.price}`,
                period: p.period,
                features: [],
                isPopular: false,
            })),
            classes: [],
            owner: {
                id: userProfile?.id || 'owner-id',
                name: userProfile?.name || 'You (Owner)',
                avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
            },
            trainers: (formData.trainers || []).map((t, i) => ({
                id: i + 1,
                name: t,
                specialty: 'Trainer',
                avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
            })),
            events: (formData.events || []).map((e, i) => ({
                id: `e-${i}`,
                title: e.title || 'Event',
                date: e.date || 'Coming Soon',
                imageUrl: '',
            })),
            contact: {
                phone: formData.contactPhone || '',
                email: formData.contactEmail || '',
                website: formData.website || '',
                instagram: formData.instagram || '',
                facebook: formData.facebook || '',
            },
            faqs: (formData.faqs || []).map((f, i) => ({
                id: `faq-${i}`,
                question: f.question || '',
                answer: f.answer || '',
            })),
            amenities: (formData.amenities || []).map((a, i) => ({
                id: `amenity-${i}`,
                name: a,
                icon: 'dumbbell.fill',
            })),
            equipment: formData.equipment || [],
        };
    };

    return {
        currentStepIndex,
        currentStep,
        isLastStep,
        isPreviewing,
        setIsPreviewing,
        isLoading,
        formData,
        errors,
        updateField,
        toggleSelection,
        handleNext,
        handleBack,
        handleSubmit,
        getPreviewData,
    };
}
