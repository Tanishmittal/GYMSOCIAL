import { supabase } from '@/services/client';
import { GymFormData } from '@/types';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';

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
            setIsLoading(true);
            const { GymService } = await import('@/services/gym.service');
            const { StorageService } = await import('@/services/storage.service'); // Dynamic import to avoid circular dependencies if any, though standard import is fine too

            // Helper to upload if local
            const uploadIfLocal = async (uri: string, type: 'logos' | 'covers' | 'gallery'): Promise<string> => {
                if (!uri) return '';
                if (uri.startsWith('http') || uri.startsWith('https')) return uri; // Already remote

                const { data, error } = await StorageService.uploadImage('gyms', type, uri);
                if (error) throw new Error(`Failed to upload ${type}: ${error.message}`);
                return data || '';
            };

            // 1. Upload Images Parallel
            const [logoUrl, headerUrl, gallery] = await Promise.all([
                uploadIfLocal(formData.logoUrl, 'logos'),
                uploadIfLocal(formData.headerUrl, 'covers'),
                Promise.all((formData.gallery || []).map(uri => uploadIfLocal(uri, 'gallery')))
            ]);

            const finalData = {
                ...formData,
                logoUrl,
                headerUrl,
                gallery
            };

            let result;

            if (isEditMode) {
                result = await GymService.updateGym(editId as string, finalData);
            } else {
                result = await GymService.createGym(finalData);
            }

            if (result.error) throw result.error;

            if (Platform.OS === 'web') {
                window.alert(isEditMode ? "Gym Profile Updated!" : "Gym Profile Published!");
                router.replace('/my-gyms');
            } else {
                Alert.alert("Success", isEditMode ? "Gym Profile Updated!" : "Gym Profile Published!", [
                    { text: "OK", onPress: () => router.replace('/my-gyms') }
                ]);
            }
        } catch (err: any) {
            console.error('Error publishing gym:', err);
            Alert.alert("Error", err.message || "Failed to save gym profile");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async () => {
        const performDelete = async () => {
            try {
                setIsLoading(true);
                const { GymService } = await import('@/services/gym.service');
                // Ensure we have an editId to delete
                if (!editId) return;

                const { error } = await GymService.deleteGym(editId as string);
                if (error) throw error;

                if (Platform.OS === 'web') {
                    window.alert("Gym deleted successfully");
                    router.replace('/hub');
                } else {
                    Alert.alert("Success", "Gym deleted successfully", [
                        { text: "OK", onPress: () => router.replace('/hub') }
                    ]);
                }
            } catch (err: any) {
                console.error('Error deleting gym:', err);
                if (Platform.OS === 'web') {
                    window.alert(err.message || "Failed to delete gym");
                } else {
                    Alert.alert("Error", err.message || "Failed to delete gym");
                }
            } finally {
                setIsLoading(false);
            }
        };

        if (Platform.OS === 'web') {
            if (window.confirm("Are you sure you want to delete this gym?\n\nThis action cannot be undone.")) {
                performDelete();
            }
        } else {
            Alert.alert(
                "Delete Gym",
                "Are you sure you want to delete this gym? This action cannot be undone.",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Delete",
                        style: "destructive",
                        onPress: performDelete
                    }
                ]
            );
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

            logoUrl: formData.logoUrl || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200&auto=format&fit=crop&q=80',
            headerUrl: formData.headerUrl || 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=1200&auto=format&fit=crop&q=80',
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

            trainers: (formData.trainers || []).map((t, i) => ({ id: i, name: t, avatar: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150&auto=format&fit=crop&q=80', specialty: 'Trainer' })),
            members: [],
            events: (formData.events || []).map((e, i) => {
                const parts = e.split('-');
                return {
                    id: `ev-${i}`,
                    title: parts[0]?.trim() || e,
                    date: parts[1]?.trim() || 'Upcoming',
                    imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80'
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
        handleDelete,
    };
}
