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
    const { trainer: trainerIdParam } = useLocalSearchParams();
    const router = useRouter();

    const [selectedDate, setSelectedDate] = useState(UPCOMING_DAYS[0].full);
    const [selectedType, setSelectedType] = useState(trainerIdParam ? 'trainer' : 'access');
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [gymId, setGymId] = useState<string | null>(null);
    const [classes, setClasses] = useState<any[]>([]);

    useEffect(() => {
        // Fetch a default gym context
        GymService.getNearbyGyms(1).then(res => {
            if (res.data && res.data[0]) {
                setGymId(res.data[0].id);
            }
        });
    }, []);

    useEffect(() => {
        if (gymId && selectedDate) {
            GymService.getClassSchedule(gymId, selectedDate).then(res => {
                if (res.data) setClasses(res.data);
            });
        }
    }, [gymId, selectedDate]);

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

            // Find class matching the time if type is class
            let bookingId = 'session-placeholder';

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
                    bookingId = matchedClass.id;
                }
            }

            const { error } = await GymService.bookClass(bookingId);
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
        handleConfirm,
        handleCancel: safelyBack,
        handleDone: safelyBack,
        upcomingDays: UPCOMING_DAYS,
    };
}
