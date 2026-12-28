import { GymService } from '@/services/gym.service';
import { StorageService } from '@/services/storage.service';
import { GymFormData } from '@/types';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CLEAN_REGEX = /[\s\(\)\-\+\.]/g;

export function useEditGymPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const [formData, setFormData] = useState<Omit<GymFormData, 'pricing'>>({
        name: '',
        location: '',
        contactPhone: '',
        contactEmail: '',
        website: '',
        instagram: '',
        facebook: '',
        about: '',
        hours: '',
        membershipTimezone: '',
        logoUrl: '',
        headerUrl: '',
        gallery: [],
        amenities: [],
        equipment: [],
        classes: [],
        trainers: [],
        events: [],
        faqs: [],
    });

    useEffect(() => {
        if (!id) return;
        const loadGymData = async () => {
            setIsLoading(true);
            try {
                const { data, error } = await GymService.getGym(id);
                if (error || !data) {
                    Alert.alert('Error', 'Could not load gym details.');
                    router.back();
                    return;
                }

                // Only the owner may edit this profile
                const { isOwner } = await GymService.isGymOwner(id, data.owner_id);
                if (!isOwner) {
                    Alert.alert('Not allowed', 'Only the gym owner can edit this profile.');
                    router.replace(`/gym/${id}`);
                    return;
                }

                const config = data.config || {};
                setFormData({
                    name: data.name || '',
                    location: data.address || '',
                    mapUrl: data.map_url || '',
                    contactPhone: config.contact?.phone || '',
                    contactEmail: config.contact?.email || '',
                    website: config.contact?.website || '',
                    instagram: config.contact?.instagram || '',
                    facebook: config.contact?.facebook || '',
                    about: data.description || '',
                    hours: config.access || '',
                    membershipTimezone: data.membership_timezone || 'Asia/Kolkata',
                    logoUrl: config.logoUrl || '',
                    headerUrl: data.image_url || '',
                    gallery: config.gallery || [],
                    amenities: data.amenities?.map((a: any) => a.name) || [],
                    equipment: config.equipment || [],
                    classes: data.classes || [],
                    trainers: config.trainers || [],
                    events: config.events || [],
                    faqs: config.faqs || [],
                });
            } catch (e) {
                console.error('Error fetching gym for edit:', e);
            } finally {
                setIsLoading(false);
            }
        };
        loadGymData();
    }, [id, router]);

    const updateField = (field: keyof typeof formData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};

        const trimmedName = formData.name?.trim() || '';
        if (!trimmedName) {
            newErrors.name = 'Gym name is required';
        } else if (trimmedName.length < 2) {
            newErrors.name = 'Gym name must be at least 2 characters';
        }

        const trimmedLocation = formData.location?.trim() || '';
        if (!trimmedLocation) {
            newErrors.location = 'Location is required';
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

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const pickLogo = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            updateField('logoUrl', result.assets[0].uri);
        }
    };

    const pickBanner = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [16, 9],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            updateField('headerUrl', result.assets[0].uri);
        }
    };

    const pickGalleryPhotos = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets.length > 0) {
            const newUris = result.assets.map(a => a.uri);
            updateField('gallery', [...(formData.gallery || []), ...newUris]);
        }
    };

    const removeGalleryPhoto = (index: number) => {
        const next = [...(formData.gallery || [])];
        next.splice(index, 1);
        updateField('gallery', next);
    };

    const handleSave = async () => {
        if (!validate()) return;
        if (!id) return;

        try {
            setIsSaving(true);

            // Upload any newly selected local images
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
                mapUrl: formData.mapUrl?.trim() || '',
                contactEmail: formData.contactEmail?.trim() || '',
                contactPhone: formData.contactPhone?.trim() || '',
                logoUrl,
                headerUrl,
                gallery,
            };

            const result = await GymService.updateGym(id, finalData);
            const { error } = result;
            if (error) throw error;

            if (('mapLocationUnresolved' in result) && result.mapLocationUnresolved) {
                if (Platform.OS === 'web') {
                    window.alert('Gym profile updated. The map link was saved, but its coordinates could not be determined. Use a full Google Maps place link to enable distance sorting.');
                    router.back();
                    return;
                }
                Alert.alert('Gym profile updated', 'The map link was saved, but its coordinates could not be determined. Use a full Google Maps place link to enable distance sorting.', [
                    { text: 'OK', onPress: () => router.back() },
                ]);
                return;
            }
            if (Platform.OS === 'web') {
                window.alert('Gym Profile Updated!');
                router.back();
            } else {
                Alert.alert('Success', 'Gym Profile Updated!', [
                    { text: 'OK', onPress: () => router.back() },
                ]);
            }
        } catch (err: any) {
            console.error('Error saving gym:', err);
            Alert.alert('Error', err.message || 'Failed to update gym profile');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = () => {
        if (!id) return;
        const confirmDelete = async () => {
            try {
                setIsSaving(true);
                const { error } = await GymService.deleteGym(id);
                if (error) throw error;

                if (Platform.OS === 'web') {
                    window.alert('Gym deleted successfully.');
                    router.replace('/my-gyms');
                } else {
                    Alert.alert('Deleted', 'Gym deleted successfully.', [
                        { text: 'OK', onPress: () => router.replace('/my-gyms') },
                    ]);
                }
            } catch (err: any) {
                console.error('Error deleting gym:', err);
                Alert.alert('Error', err.message || 'Could not delete gym.');
            } finally {
                setIsSaving(false);
            }
        };

        if (Platform.OS === 'web') {
            if (window.confirm('Are you sure you want to delete this gym profile? This action is irreversible.')) {
                confirmDelete();
            }
        } else {
            Alert.alert(
                'Delete Gym Profile',
                'Are you sure you want to delete this gym profile? All classes, plans, and photos will be removed.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: confirmDelete },
                ]
            );
        }
    };

    return {
        id,
        formData,
        errors,
        isLoading,
        isSaving,
        updateField,
        pickLogo,
        pickBanner,
        pickGalleryPhotos,
        removeGalleryPhoto,
        handleSave,
        handleDelete,
        handleCancel: () => router.back(),
    };
}
