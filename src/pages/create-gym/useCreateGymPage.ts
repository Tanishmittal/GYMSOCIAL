import { GymDraft, GymDraftService } from '@/services/gym-draft.service';
import { supabase } from '@/services/client';
import { GymFormData } from '@/types';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';

export type Step = 'info' | 'media' | 'details';

export const STEPS: Step[] = ['info', 'media', 'details'];
export const STEP_TITLES = {
    info: 'Essentials',
    media: 'Visuals',
    details: 'Offerings & Team',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CLEAN_REGEX = /[\s\(\)\-\+\.]/g;

export function useCreateGymPage() {
    const router = useRouter();
    const { draftId, resume } = useLocalSearchParams<{ draftId?: string; resume?: string }>();

    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [userProfile, setUserProfile] = useState<{ name: string; id: string } | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isDraftSaved, setIsDraftSaved] = useState(false);
    const isInitialMount = useRef(true);
    const [initialDraftId] = useState(() => draftId || `draft_${Date.now()}`);
    const activeDraftId = useRef(initialDraftId);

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
        mapUrl: '',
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

    // If navigated with draftId or resume=true, restore the specific draft
    useEffect(() => {
        if (!userProfile?.id) return;
        if (!draftId && resume !== 'true') return;

        const loadResumeDraft = async () => {
            let draft: GymDraft | null = null;
            if (draftId) {
                draft = await GymDraftService.getDraftById(userProfile.id, draftId);
                if (draft) {
                    activeDraftId.current = draft.id;
                }
            } else if (resume === 'true') {
                draft = await GymDraftService.getDraft(userProfile.id);
                if (draft) {
                    activeDraftId.current = draft.id;
                }
            }

            if (draft) {
                setFormData(draft.data);
                if (typeof draft.stepIndex === 'number' && draft.stepIndex < STEPS.length) {
                    setCurrentStepIndex(draft.stepIndex);
                }
            }
        };
        loadResumeDraft();
    }, [userProfile?.id, draftId, resume]);

    // Auto-save draft when meaningful data has been entered
    useEffect(() => {
        if (!userProfile?.id) return;
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        const hasContent = Boolean(
            formData.name?.trim() ||
            formData.location?.trim() ||
            formData.about?.trim() ||
            formData.logoUrl ||
            formData.headerUrl ||
            formData.gallery?.length ||
            formData.amenities?.length ||
            formData.pricing?.length ||
            formData.trainers?.length ||
            formData.faqs?.length
        );

        if (hasContent) {
            const timer = setTimeout(async () => {
                await GymDraftService.saveDraft(userProfile.id, activeDraftId.current, formData, currentStepIndex);
                setIsDraftSaved(true);
            }, 600);
            return () => clearTimeout(timer);
        }
    }, [formData, currentStepIndex, userProfile?.id]);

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

            const trimmedMapUrl = formData.mapUrl?.trim() || '';
            if (trimmedMapUrl && !/^https?:\/\//i.test(trimmedMapUrl)) {
                newErrors.mapUrl = 'Map link must start with https:// or http://';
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
            handleSubmit();
        }
    };

    const handleBack = () => {
        if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
        } else {
            router.back();
        }
    };

    const publishing = useRef(false);
    const handleSubmit = async () => {
        if (publishing.current) return;
        if (!validateStep('info')) {
            setCurrentStepIndex(0);
            return;
        }

        publishing.current = true;
        const uploaded = new Map<string, string>();
        try {
            setIsLoading(true);
            const { GymService } = await import('@/services/gym.service');
            const { StorageService } = await import('@/services/storage.service');

            const uploadIfLocal = async (uri: string, type: 'logos' | 'covers' | 'gallery'): Promise<string> => {
                if (!uri) return '';
                if (uri.startsWith('http://') || uri.startsWith('https://')) return uri;

                const cached = uploaded.get(type + "/" + uri);
                if (cached) return cached;
                const { data, error } = await StorageService.uploadImage('gyms', type, uri);
                if (error || !data) throw new Error(`Failed to upload ${type}: ${error?.message || 'Missing URL'}`);
                uploaded.set(type + "/" + uri, data);
                return data;
            };

            // Finish each upload before advancing so partial success can be saved to the draft.
            const logoUrl = await uploadIfLocal(formData.logoUrl, 'logos');
            const headerUrl = await uploadIfLocal(formData.headerUrl, 'covers');
            const gallery: string[] = [];
            for (const uri of formData.gallery || []) gallery.push(await uploadIfLocal(uri, 'gallery'));

            const finalData = {
                ...formData,
                name: formData.name.trim(),
                location: formData.location.trim(),
                mapUrl: formData.mapUrl?.trim() || '',
                contactEmail: formData.contactEmail?.trim() || '',
                contactPhone: formData.contactPhone?.trim() || '',
                logoUrl,
                headerUrl,
                gallery,
            };

            const result = await GymService.createGym(finalData);
            if (result.error) throw result.error;

            if (userProfile?.id) {
                await GymDraftService.deleteDraft(userProfile.id, activeDraftId.current);
            }

            if (Platform.OS === 'web') {
                window.alert('Gym Profile Published!');
                router.replace('/my-gyms');
            } else {
                Alert.alert('Success', 'Gym Profile Published!', [
                    { text: 'OK', onPress: () => router.replace('/my-gyms') },
                ]);
            }
        } catch (err: any) {
            publishing.current = false;
            if (uploaded.size) {
                const reuse = (type: string, uri: string) => uploaded.get(type + "/" + uri) ?? uri;
                setFormData(prev => ({
                    ...prev, logoUrl: reuse('logos', prev.logoUrl), headerUrl: reuse('covers', prev.headerUrl),
                    gallery: prev.gallery.map(uri => reuse('gallery', uri)),
                }));
            }
            console.error('Error publishing gym:', err);
            Alert.alert('Error', err.message || 'Failed to save gym profile');
        } finally {
            setIsLoading(false);
        }
    };

    const discardDraft = async () => {
        if (userProfile?.id) {
            await GymDraftService.deleteDraft(userProfile.id, activeDraftId.current);
            setIsDraftSaved(false);
        }
    };

    const addPlan = (plan: { name: string; price: string; period: string; currency?: string; features?: string[] }) => {
        setFormData(prev => ({
            ...prev,
            pricing: [...(prev.pricing || []), plan],
        }));
    };

    const removePlan = (index: number) => {
        setFormData(prev => ({
            ...prev,
            pricing: (prev.pricing || []).filter((_, i) => i !== index),
        }));
    };

    const updatePlan = (index: number, plan: any) => {
        setFormData(prev => ({
            ...prev,
            pricing: (prev.pricing || []).map((p, i) => (i === index ? plan : p)),
        }));
    };

    const addTrainer = (trainer: { name: string; role: string; avatar?: string }) => {
        setFormData(prev => ({
            ...prev,
            trainers: [...(prev.trainers || []), trainer as any],
        }));
    };

    const removeTrainer = (index: number) => {
        setFormData(prev => ({
            ...prev,
            trainers: (prev.trainers || []).filter((_, i) => i !== index),
        }));
    };

    const addFaq = (faq: { question: string; answer: string }) => {
        setFormData(prev => ({
            ...prev,
            faqs: [...(prev.faqs || []), faq],
        }));
    };

    const removeFaq = (index: number) => {
        setFormData(prev => ({
            ...prev,
            faqs: (prev.faqs || []).filter((_, i) => i !== index),
        }));
    };

    const updateFaq = (index: number, faq: { question: string; answer: string }) => {
        setFormData(prev => ({
            ...prev,
            faqs: (prev.faqs || []).map((f, i) => (i === index ? faq : f)),
        }));
    };

    return {
        currentStepIndex,
        currentStep,
        isLastStep,
        isLoading,
        formData,
        errors,
        updateField,
        toggleSelection,
        handleNext,
        handleBack,
        handleSubmit,
        addPlan,
        removePlan,
        updatePlan,
        addTrainer,
        removeTrainer,
        addFaq,
        removeFaq,
        updateFaq,
        isDraftSaved,
        discardDraft,
    };
}
