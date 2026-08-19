import { GymService } from '@/services/gym.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

// Dynamic Date Generator
const generateUpcomingDays = () => {
    const days = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        days.push({
            day: dayNames[date.getDay()],
            date: date.getDate().toString(),
            month: months[date.getMonth()],
            full: date.toISOString().split('T')[0]
        });
    }
    return days;
};

export const UPCOMING_DAYS = generateUpcomingDays();

export function useBookGymPage() {
    const { trainer: trainerIdParam, gymId: gymIdParam, gymName: gymNameParam } = useLocalSearchParams();
    const router = useRouter();

    const [selectedDate, setSelectedDate] = useState(UPCOMING_DAYS[0].full);
    const [selectedType, setSelectedType] = useState(trainerIdParam ? 'trainer' : 'access');
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [gymInfo, setGymInfo] = useState<{ id: string; name: string; address: string; imageUrl?: string } | null>(null);
    const [classes, setClasses] = useState<any[]>([]);

    useEffect(() => {
        const targetGymId = Array.isArray(gymIdParam) ? gymIdParam[0] : gymIdParam;
        if (targetGymId) {
            GymService.getGym(targetGymId).then(res => {
                if (res.data) {
                    setGymInfo({
                        id: res.data.id,
                        name: res.data.name,
                        address: res.data.address || 'Gym Location',
                        imageUrl: res.data.image_url || res.data.config?.logoUrl
                    });
                }
            });
        } else {
            GymService.getNearbyGyms(1).then(res => {
                if (res.data && res.data[0]) {
                    setGymInfo({
                        id: res.data[0].id,
                        name: res.data[0].name,
                        address: res.data[0].address || 'Downtown Fitness',
                        imageUrl: res.data[0].image_url
                    });
                }
            });
        }
    }, [gymIdParam]);

    useEffect(() => {
        if (gymInfo?.id && selectedDate) {
            GymService.getClassSchedule(gymInfo.id, selectedDate).then(res => {
                if (res.data) setClasses(res.data);
            });
        }
    }, [gymInfo?.id, selectedDate]);

    const handleConfirm = async () => {
        setIsSubmitting(true);
        try {
            if (selectedType === 'trainer' && trainerIdParam) {
                const { error } = await GymService.bookTrainer(trainerIdParam as string, selectedDate);
                if (error) throw error;
                setIsSuccess(true);
                return;
            }

            if (!selectedTime) return;

            let matchedClassId: string | null = null;

            if (selectedType === 'class' && classes.length > 0) {
                const matchedClass = classes.find(c => {
                    const date = new Date(c.start_time);
                    const hours = date.getHours();
                    const minutes = date.getMinutes();
                    const ampm = hours >= 12 ? 'PM' : 'AM';
                    const formatted = `${hours % 12 || 12}:${minutes.toString().padStart(2, '0')} ${ampm}`;
                    return formatted === selectedTime;
                });
                if (matchedClass) {
                    matchedClassId = matchedClass.id;
                }
            }

            const { error } = await GymService.bookClass(matchedClassId, {
                gymId: gymInfo?.id,
                bookingDate: selectedDate,
                bookingType: selectedType,
                timeSlot: selectedTime || undefined
            });

            if (error) throw error;
            setIsSuccess(true);
        } catch (err) {
            console.error('Booking failed:', err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const safelyBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    return {
        selectedDate,
        setSelectedDate,
        selectedType,
        setSelectedType,
        selectedTime,
        setSelectedTime,
        isSubmitting,
        isSuccess,
        gymInfo,
        handleConfirm,
        handleCancel: safelyBack,
        handleDone: safelyBack,
        upcomingDays: UPCOMING_DAYS,
    };
}
