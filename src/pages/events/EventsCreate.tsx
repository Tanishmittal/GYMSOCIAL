import { IconSymbol } from '@/elements/icon-symbol';
import { MediaImage } from '@/elements/media-image';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { EventService } from '@/services/event.service';
import { GymService } from '@/services/gym.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type EditableEvent = {
    id: string;
    gymId?: string | null;
    title: string;
    attendeeCount?: number;
    description?: string | null;
    imageUrl?: string | null;
    imageUrls?: string[];
    location?: string | null;
    mapUrl?: string | null;
    startsAt?: string | null;
    endsAt?: string | null;
    maxCapacity?: number | null;
};

type Props = { userId: string; onCreated: () => void };
type Gym = { id: string; name: string; image_url?: string | null; address?: string | null; map_url?: string | null; config?: { logoUrl?: string | null } | null };

const TIME_PRESETS = [
    { hour: 6, minute: 0, label: '6:00 AM' },
    { hour: 7, minute: 0, label: '7:00 AM' },
    { hour: 8, minute: 0, label: '8:00 AM' },
    { hour: 10, minute: 0, label: '10:00 AM' },
    { hour: 17, minute: 0, label: '5:00 PM' },
    { hour: 18, minute: 0, label: '6:00 PM' },
    { hour: 19, minute: 0, label: '7:00 PM' },
    { hour: 20, minute: 0, label: '8:00 PM' },
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function getMonthGrid(year: number, month: number): (Date | null)[] {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
        cells.push(new Date(year, month, day));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
}

function getInitialEventDate(): Date {
    const d = new Date();
    d.setSeconds(0, 0);
    d.setMinutes(0);
    d.setHours(d.getHours() + 1);
    return d;
}

function isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();
}

function formatDayChip(day: Date, today: Date): string {
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    if (isSameDay(day, today)) return 'Today';
    if (isSameDay(day, tomorrow)) return 'Tomorrow';
    return day.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatTime12(hour: number, minute: number): string {
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function EventsCreate(props: Props) {
    const [open, setOpen] = useState(false);
    const primary = useThemeColor({}, 'primary');
    return <>
        <Pressable accessibilityRole="button" accessibilityLabel="Create Event" onPress={() => setOpen(true)}
            style={[styles.plus, { backgroundColor: primary }]}>
            <IconSymbol name="plus" size={24} color="#fff" />
        </Pressable>
        {open && <CreateSheet {...props} close={() => setOpen(false)} />}
    </>;
}

export function EventFormModal({
    userId,
    event,
    onSaved,
    close,
}: {
    userId: string;
    event?: EditableEvent;
    onSaved: () => void;
    close: () => void;
}) {
    return <CreateSheet userId={userId} event={event} onCreated={onSaved} close={close} />;
}

function CreateSheet({ userId, event, onCreated, close }: Props & { event?: EditableEvent; close: () => void }) {
    const isEditing = !!event;
    const initialDate = (() => {
        if (event?.startsAt) {
            const parsed = new Date(event.startsAt);
            if (!Number.isNaN(parsed.getTime())) return parsed;
        }
        return getInitialEventDate();
    })();

    const [gyms, setGyms] = useState<Gym[]>();
    const [failed, setFailed] = useState(false);
    const [attempt, retry] = useState(0);
    const [gymId, selectGym] = useState<string | null>(null);
    const [title, setTitle] = useState(event?.title ?? '');
    const [description, setDescription] = useState(event?.description ?? '');
    const [imageUris, setImageUris] = useState<string[]>(() => {
        if (event?.imageUrls?.length) return event.imageUrls;
        return event?.imageUrl ? [event.imageUrl] : [];
    });
    const [details, setDetails] = useState(event?.location ?? '');
    const [mapUrl, setMapUrl] = useState(event?.mapUrl ?? '');
    const [maxCapacity, setMaxCapacity] = useState(event?.maxCapacity != null ? String(event.maxCapacity) : '');
    const [startsAt, setStartsAt] = useState<Date>(initialDate);
    const [duration, setDuration] = useState(() => {
        const minutes = event?.endsAt && event.startsAt
            ? (Date.parse(event.endsAt) - Date.parse(event.startsAt)) / 60000 : 0;
        return minutes > 0 ? String(minutes) : '';
    });
    const [calendarMonth, setCalendarMonth] = useState<Date>(
        () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
    );
    const [activePicker, setActivePicker] = useState<'date' | 'time' | null>(null);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const lock = useRef(false);
    const color = useThemeColor({}, 'text');
    const secondary = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const backgroundColor = useThemeColor({}, 'card');
    const primary = useThemeColor({}, 'primary');
    const insets = useSafeAreaInsets();

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
        const showSub = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
        const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        void (async () => {
            try {
                const result = await GymService.listManagedGymSummaries(userId, controller.signal);
                if (result.error) throw result.error;
                if (!controller.signal.aborted) {
                    const list = result.data ?? [];
                    setGyms(list);
                    if (isEditing && event?.gymId) {
                        selectGym(event.gymId);
                    } else if (!isEditing && list.length === 1) {
                        selectGym(list[0].id);
                    }
                }
            } catch {
                if (!controller.signal.aborted) setFailed(true);
            }
        })();
        return () => controller.abort();
    }, [userId, attempt, isEditing, event?.gymId]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthCells = getMonthGrid(calendarMonth.getFullYear(), calendarMonth.getMonth());
    const canGoPrevMonth =
        calendarMonth.getFullYear() > today.getFullYear() ||
        (calendarMonth.getFullYear() === today.getFullYear() && calendarMonth.getMonth() > today.getMonth());

    const shiftMonth = (delta: number) => {
        setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
    };

    const selectDay = (day: Date) => {
        setStartsAt(prev => {
            const next = new Date(day);
            next.setHours(prev.getHours(), prev.getMinutes(), 0, 0);
            return next;
        });
        setActivePicker(null);
        setError('');
    };

    const setTime = (hour: number, minute: number) => {
        setStartsAt(prev => {
            const next = new Date(prev);
            next.setHours(hour, minute, 0, 0);
            return next;
        });
        setError('');
    };

    const adjustHour = (delta: number) => {
        setStartsAt(prev => {
            const next = new Date(prev);
            next.setHours((prev.getHours() + delta + 24) % 24, prev.getMinutes(), 0, 0);
            return next;
        });
        setError('');
    };

    const adjustMinute = (delta: number) => {
        setStartsAt(prev => {
            const next = new Date(prev);
            next.setHours(prev.getHours(), (prev.getMinutes() + delta + 60) % 60, 0, 0);
            return next;
        });
        setError('');
    };

    const MAX_IMAGES = 5;

    const pickImages = async () => {
        if (saving) return;
        const remaining = MAX_IMAGES - imageUris.length;
        if (remaining <= 0) {
            setError(`You can add up to ${MAX_IMAGES} images.`);
            return;
        }
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsMultipleSelection: true,
                selectionLimit: remaining,
                quality: 0.8,
            });
            if (!result.canceled && result.assets.length > 0) {
                const picked = result.assets.map(asset => asset.uri).filter(Boolean);
                setImageUris(prev => [...prev, ...picked].slice(0, MAX_IMAGES));
                setError('');
            }
        } catch {
            setError('Could not open image library. Please try again.');
        }
    };

    const removeImageAt = (index: number) => {
        if (saving) return;
        setImageUris(prev => prev.filter((_, i) => i !== index));
    };

    const publish = async () => {
        if (lock.current) return;
        const name = title.trim();
        if (!name) return setError('Enter a name.');
        if (!isEditing && !gymId) return setError('Select your gym.');
        if (!isEditing && !(startsAt.getTime() > Date.now())) {
            return setError('Pick a future date and time.');
        }
        const trimmedCap = maxCapacity.trim();
        let parsedCapacity: number | undefined;
        if (trimmedCap) {
            const num = Number(trimmedCap);
            if (!Number.isInteger(num) || num < 1 || num > 10000) {
                return setError('Enter a max capacity between 1 and 10000.');
            }
            parsedCapacity = num;
        }
        const durationMinutes = duration ? Number(duration) : 0;
        if (duration && (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 10080)) {
            return setError('Enter a duration between 1 and 10080 minutes.');
        }
        const endsAt = durationMinutes ? new Date(startsAt.getTime() + durationMinutes * 60000).toISOString() : null;
        const trimmedMapUrl = mapUrl.trim();
        if (trimmedMapUrl && !/^https?:\/\//i.test(trimmedMapUrl)) {
            return setError('Map link must start with https:// or http://');
        }
        lock.current = true;
        setSaving(true);
        setError('');
        try {
            const finalImageUrls: string[] = [];
            for (const uri of imageUris) {
                if (uri.startsWith('http://') || uri.startsWith('https://')) {
                    finalImageUrls.push(uri);
                    continue;
                }
                const upload = await StorageService.uploadImage('gyms', 'events', uri);
                if (upload.error || !upload.data) {
                    setError('Could not upload one or more images. Please try again.');
                    return;
                }
                finalImageUrls.push(upload.data);
            }
            const result = isEditing && event
                ? await EventService.updateEvent(event.id, {
                    title: name,
                    description: description.trim(),
                    imageUrls: finalImageUrls,
                    location: details.trim(),
                    mapUrl: trimmedMapUrl || null,
                    startsAt: startsAt.toISOString(),
                    endsAt,
                    maxCapacity: parsedCapacity ?? 30,
                })
                : await EventService.createEvent(gymId!, {
                    title: name,
                    description: description.trim() || undefined,
                    imageUrls: finalImageUrls,
                    location: details.trim(),
                    mapUrl: trimmedMapUrl || null,
                    startsAt: startsAt.toISOString(),
                    endsAt,
                    maxCapacity: parsedCapacity,
                });
            if (result.error || !result.data) {
                setError(result.error?.code === '42501'
                    ? 'Check your gym permissions and accept the community guidelines before publishing.'
                    : isEditing
                        ? 'Could not update event. Please try again.'
                        : 'Could not confirm publication. Check Events before retrying.');
                return;
            }
            close();
            onCreated();
        } catch {
            setError(isEditing ? 'Could not update event. Please try again.' : 'Could not confirm publication. Check Events before retrying.');
        } finally {
            lock.current = false;
            setSaving(false);
        }
    };

    const confirmDelete = () => {
        if (!event || lock.current) return;
        Alert.alert(
            'Delete event',
            event.attendeeCount ? `This event has ${event.attendeeCount} attendees. Delete "${event.title}"?` : `Are you sure you want to delete "${event.title}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                        void (async () => {
                            if (lock.current) return;
                            lock.current = true;
                            setSaving(true);
                            setError('');
                            try {
                                const { error: delError } = await EventService.deleteEvent(event.id);
                                if (delError) {
                                    setError('Could not delete event. Please try again.');
                                    return;
                                }
                                close();
                                onCreated();
                            } catch {
                                setError('Could not delete event. Please try again.');
                            } finally {
                                lock.current = false;
                                setSaving(false);
                            }
                        })();
                    },
                },
            ],
        );
    };

    const input = [styles.input, { color, borderColor }];
    const cancel = () => { if (!lock.current) close(); };

    const sheetBottomPadding = keyboardOpen ? 16 : Math.min(Math.max(insets.bottom, 16), 64) + 8;

    return <Modal transparent animationType="slide" onRequestClose={cancel}>
        <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <Pressable accessibilityLabel="Dismiss" style={StyleSheet.absoluteFill} onPress={cancel} />
            <View style={[styles.sheet, { backgroundColor, paddingBottom: sheetBottomPadding }]}>
                <View style={styles.row}>
                    <ThemedText type="subtitle">{isEditing ? 'Edit event' : 'New event'}</ThemedText>
                    <Pressable accessibilityRole="button" onPress={cancel} hitSlop={10}><ThemedText>Cancel</ThemedText></Pressable>
                </View>
                <ScrollView
                    style={{ flexShrink: 1 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ gap: 12, paddingBottom: 20 }}
                >
                    {!isEditing && !gyms && (failed ? <Pressable onPress={() => { setFailed(false); retry(n => n + 1); }}>
                        <ThemedText type="link">Couldn’t load your gyms. Retry</ThemedText>
                    </Pressable> : <ThemedText>Checking your gyms…</ThemedText>)}

                    {!isEditing && gyms && gyms.length === 0 && (
                        <ThemedText style={{ color: secondary }}>
                            Only gym owners and staff can publish events.
                        </ThemedText>
                    )}

                    {(isEditing || (gyms && gyms.length > 0)) && <>
                        {!isEditing && gyms && <>
                        <ThemedText style={{ fontWeight: '600' }}>Select gym</ThemedText>
                        <View style={styles.options}>
                            {gyms.map(gym => {
                                const selected = gym.id === gymId;
                                const initial = (gym.name || 'G').trim().charAt(0).toUpperCase();
                                const avatarUrl = gym.config?.logoUrl || gym.image_url || null;
                                return (
                                    <Pressable
                                        key={gym.id}
                                        disabled={saving}
                                        accessibilityRole="radio"
                                        accessibilityState={{ checked: selected }}
                                        style={[
                                            styles.gymOption,
                                            {
                                                borderColor: selected ? primary : borderColor,
                                                borderWidth: selected ? 1.5 : 1,
                                            },
                                        ]}
                                        onPress={() => selectGym(gym.id)}
                                    >
                                        {avatarUrl ? (
                                            <Image source={{ uri: avatarUrl }} style={styles.gymAvatar} />
                                        ) : (
                                            <View style={[styles.gymAvatarFallback, { backgroundColor: primary }]}>
                                                <ThemedText style={styles.gymAvatarText}>{initial}</ThemedText>
                                            </View>
                                        )}
                                        <ThemedText style={{ fontWeight: selected ? '700' : '500' }}>
                                            {gym.name}
                                        </ThemedText>
                                        {selected && <IconSymbol name="checkmark.circle.fill" size={16} color={primary} />}
                                    </Pressable>
                                );
                            })}
                        </View>
                        </>}
                        <View style={styles.fieldGroup}>
                            <View style={styles.mediaHeaderRow}>
                                <ThemedText style={styles.fieldLabel}>Photos</ThemedText>
                                <ThemedText style={{ fontSize: 12, color: secondary }}>
                                    {imageUris.length}/{MAX_IMAGES}
                                </ThemedText>
                            </View>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.carouselStrip}
                            >
                                {imageUris.length < MAX_IMAGES && (
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel="Add photos"
                                        disabled={saving}
                                        onPress={pickImages}
                                        style={[styles.addPhotoTile, { borderColor }]}
                                    >
                                        <IconSymbol name="photo" size={22} color={secondary} />
                                        <ThemedText style={{ fontSize: 12, color: secondary, fontWeight: '600' }}>
                                            Add
                                        </ThemedText>
                                    </Pressable>
                                )}
                                {imageUris.map((uri, index) => (
                                    <View key={`${uri}-${index}`} style={[styles.thumbWrap, { borderColor }]}>
                                        <MediaImage source={{ uri }} style={styles.thumbImage} resizeMode="cover" />
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel={`Remove photo ${index + 1}`}
                                            disabled={saving}
                                            hitSlop={6}
                                            onPress={() => removeImageAt(index)}
                                            style={styles.removeThumbBtn}
                                        >
                                            <IconSymbol name="xmark" size={12} color="#fff" />
                                        </Pressable>
                                    </View>
                                ))}
                            </ScrollView>
                        </View>
                        <View style={styles.fieldGroup}>
                            <ThemedText style={styles.fieldLabel}>Event name *</ThemedText>
                            <TextInput placeholder="e.g., Sunday Strength Meet" accessibilityLabel="Name" placeholderTextColor={secondary} style={input}
                                value={title} onChangeText={setTitle} maxLength={100} editable={!saving} />
                        </View>
                        <View style={styles.fieldGroup}>
                            <ThemedText style={styles.fieldLabel}>Description</ThemedText>
                            <TextInput placeholder="Optional details about the event" accessibilityLabel="Description"
                                placeholderTextColor={secondary} style={[input, styles.multilineInput]}
                                value={description} onChangeText={setDescription} maxLength={500}
                                multiline numberOfLines={3} textAlignVertical="top" editable={!saving} />
                        </View>
                        <View style={styles.fieldGroup}>
                            <View style={styles.mediaHeaderRow}>
                                <ThemedText style={styles.fieldLabel}>Address / Location</ThemedText>
                                {(() => {
                                    const targetGymId = isEditing ? (event?.gymId ?? gymId) : gymId;
                                    const selectedGym = gyms?.find(g => g.id === targetGymId);
                                    const gymAddress = selectedGym?.address?.trim();
                                    const gymMapUrl = selectedGym?.map_url?.trim();
                                    const hasUsableAddress = Boolean(gymAddress && gymAddress !== 'Unknown Location');
                                    if (!hasUsableAddress && !gymMapUrl) return null;
                                    return (
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="Use gym address"
                                            disabled={saving}
                                            hitSlop={6}
                                            onPress={() => {
                                                if (hasUsableAddress && gymAddress) {
                                                    if (/^https?:\/\//i.test(gymAddress)) {
                                                        setMapUrl(gymMapUrl || gymAddress);
                                                    } else {
                                                        setDetails(gymAddress);
                                                        setMapUrl(
                                                            gymMapUrl ||
                                                            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gymAddress)}`,
                                                        );
                                                    }
                                                } else if (gymMapUrl) {
                                                    setMapUrl(gymMapUrl);
                                                }
                                                setError('');
                                            }}
                                            style={styles.useGymAddrBtn}
                                        >
                                            <IconSymbol name="location.fill" size={12} color={primary} />
                                            <ThemedText style={[styles.useGymAddrText, { color: primary }]}>
                                                Use gym address
                                            </ThemedText>
                                        </Pressable>
                                    );
                                })()}
                            </View>
                            <TextInput placeholder="e.g., Main Floor, Studio B, Sector 14" accessibilityLabel="Address or location"
                                placeholderTextColor={secondary} style={input} value={details} onChangeText={setDetails}
                                maxLength={150} editable={!saving} />
                        </View>
                        <View style={styles.fieldGroup}>
                            <ThemedText style={styles.fieldLabel}>Map link (optional)</ThemedText>
                            <TextInput placeholder="https://maps.google.com/..." accessibilityLabel="Map link"
                                placeholderTextColor={secondary} style={input} value={mapUrl} onChangeText={setMapUrl}
                                autoCapitalize="none" autoCorrect={false} keyboardType="url"
                                maxLength={500} editable={!saving} />
                        </View>
                        <View style={styles.fieldGroup}>
                            <ThemedText style={styles.fieldLabel}>Max capacity</ThemedText>
                            <TextInput placeholder="Default 30" accessibilityLabel="Max capacity"
                                placeholderTextColor={secondary} style={input} value={maxCapacity}
                                onChangeText={(text) => setMaxCapacity(text.replace(/[^0-9]/g, ''))}
                                keyboardType="number-pad" maxLength={5} editable={!saving} />
                        </View>
                        <View style={styles.pickerBlock}>
                            <ThemedText style={{ fontWeight: '600' }}>Start time</ThemedText>
                            <View style={styles.dateTimeRow}>
                                <Pressable
                                    disabled={saving}
                                    onPress={() => setActivePicker('date')}
                                    style={[
                                        styles.input,
                                        styles.dateTimeField,
                                        { borderColor: activePicker === 'date' ? primary : borderColor },
                                    ]}
                                >
                                    <IconSymbol name="calendar" size={16} color={activePicker === 'date' ? primary : secondary} />
                                    <ThemedText style={{ fontWeight: '600' }}>
                                        {formatDayChip(startsAt, today)}
                                    </ThemedText>
                                </Pressable>

                                <Pressable
                                    disabled={saving}
                                    onPress={() => setActivePicker('time')}
                                    style={[
                                        styles.input,
                                        styles.dateTimeField,
                                        { borderColor: activePicker === 'time' ? primary : borderColor },
                                    ]}
                                >
                                    <IconSymbol name="clock" size={16} color={activePicker === 'time' ? primary : secondary} />
                                    <ThemedText style={{ fontWeight: '600' }}>
                                        {formatTime12(startsAt.getHours(), startsAt.getMinutes())}
                                    </ThemedText>
                                </Pressable>
                            </View>
                        </View>
                        <View style={styles.fieldGroup}>
                            <ThemedText style={styles.fieldLabel}>Duration in minutes (optional)</ThemedText>
                            <TextInput accessibilityLabel="Duration in minutes" placeholder="e.g. 60"
                                placeholderTextColor={secondary} style={input} keyboardType="number-pad"
                                value={duration} editable={!saving}
                                onChangeText={value => setDuration(value.replace(/[^0-9]/g, ''))} />
                        </View>
                        {!isEditing && (
                            <ThemedText style={{ color: secondary }}>Gym followers will receive an in-app update.</ThemedText>
                        )}
                        {!!error && <ThemedText accessibilityRole="alert">{error}</ThemedText>}
                        {!isEditing && <Pressable accessibilityRole="button" disabled={saving} onPress={() =>
                            Alert.alert(title.trim() || 'Event preview',
                                `${startsAt.toLocaleString()}\n${details || 'Location not set'}\n${description}`,
                                [{ text: 'Back to editing', style: 'cancel' }, { text: 'Publish', onPress: () => void publish() }])
                        } style={[styles.deleteBtn, { borderColor }]}>
                            <ThemedText style={{ color: primary, fontWeight: '700' }}>Preview event</ThemedText>
                        </Pressable>}
                        <Pressable accessibilityRole="button" disabled={saving} onPress={publish}
                            style={[styles.publish, { backgroundColor: primary }]}>
                            <ThemedText style={{ color: '#fff', fontWeight: '700' }}>
                                {saving
                                    ? (isEditing ? 'Saving…' : 'Publishing…')
                                    : (isEditing ? 'Save changes' : 'Publish event')}
                            </ThemedText>
                        </Pressable>
                        {isEditing && (
                            <Pressable
                                accessibilityRole="button"
                                disabled={saving}
                                onPress={confirmDelete}
                                style={[styles.deleteBtn, { borderColor }]}
                            >
                                <ThemedText style={{ color: '#F04438', fontWeight: '700' }}>Delete event</ThemedText>
                            </Pressable>
                        )}
                    </>}
                </ScrollView>
            </View>
        </KeyboardAvoidingView>

        <Modal
            visible={activePicker !== null}
            transparent
            animationType="fade"
            onRequestClose={() => setActivePicker(null)}
        >
            <View style={styles.popupOverlay}>
                <Pressable accessibilityLabel="Close picker" style={StyleSheet.absoluteFill} onPress={() => setActivePicker(null)} />
                <View style={[styles.popupCard, { backgroundColor, borderColor }]}>
                    <View style={styles.popupHeader}>
                        <ThemedText type="subtitle">
                            {activePicker === 'date' ? 'Select date' : 'Select time'}
                        </ThemedText>
                        <Pressable accessibilityRole="button" onPress={() => setActivePicker(null)} hitSlop={10}>
                            <ThemedText style={{ fontWeight: '700', color: primary }}>Done</ThemedText>
                        </Pressable>
                    </View>

                    {activePicker === 'date' && (
                        <View style={styles.calendarBody}>
                            <View style={styles.calendarHeader}>
                                <Pressable
                                    onPress={() => shiftMonth(-1)}
                                    disabled={!canGoPrevMonth}
                                    style={[styles.calNavBtn, { opacity: canGoPrevMonth ? 1 : 0.3 }]}
                                    hitSlop={8}
                                    accessibilityRole="button"
                                    accessibilityLabel="Previous month"
                                >
                                    <ThemedText style={styles.calNavText}>‹</ThemedText>
                                </Pressable>
                                <ThemedText style={styles.calendarMonthTitle}>
                                    {calendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                                </ThemedText>
                                <Pressable
                                    onPress={() => shiftMonth(1)}
                                    style={styles.calNavBtn}
                                    hitSlop={8}
                                    accessibilityRole="button"
                                    accessibilityLabel="Next month"
                                >
                                    <ThemedText style={styles.calNavText}>›</ThemedText>
                                </Pressable>
                            </View>

                            <View style={styles.calendarWeekRow}>
                                {WEEKDAYS.map(wd => (
                                    <ThemedText key={wd} style={[styles.calendarWeekday, { color: secondary }]}>
                                        {wd}
                                    </ThemedText>
                                ))}
                            </View>

                            <View style={styles.calendarGrid}>
                                {monthCells.map((cell, idx) => {
                                    if (!cell) {
                                        return <View key={`empty-${idx}`} style={styles.calendarCell} />;
                                    }
                                    const isPast = cell.getTime() < today.getTime();
                                    const isSelected = isSameDay(cell, startsAt);
                                    const isToday = isSameDay(cell, today);
                                    return (
                                        <Pressable
                                            key={cell.toISOString()}
                                            disabled={saving || isPast}
                                            onPress={() => selectDay(cell)}
                                            style={styles.calendarCell}
                                        >
                                            <View
                                                style={[
                                                    styles.calendarDayCircle,
                                                    isSelected && { backgroundColor: primary },
                                                    !isSelected && isToday && { borderWidth: 1, borderColor: primary },
                                                ]}
                                            >
                                                <ThemedText
                                                    style={{
                                                        fontSize: 13,
                                                        fontWeight: isSelected || isToday ? '700' : '500',
                                                        color: isSelected ? '#fff' : color,
                                                        opacity: isPast ? 0.3 : 1,
                                                    }}
                                                >
                                                    {cell.getDate()}
                                                </ThemedText>
                                            </View>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>
                    )}

                    {activePicker === 'time' && (
                        <View style={styles.pickerBlock}>
                            <View style={styles.presetGrid}>
                                {TIME_PRESETS.map((preset) => {
                                    const selected = startsAt.getHours() === preset.hour && startsAt.getMinutes() === preset.minute;
                                    return (
                                        <Pressable
                                            key={preset.label}
                                            disabled={saving}
                                            onPress={() => setTime(preset.hour, preset.minute)}
                                            style={[
                                                styles.chip,
                                                {
                                                    borderColor: selected ? primary : borderColor,
                                                    backgroundColor: selected ? primary : 'transparent',
                                                },
                                            ]}
                                        >
                                            <ThemedText style={{ fontSize: 12, fontWeight: '700', color: selected ? '#fff' : color }}>
                                                {preset.label}
                                            </ThemedText>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            <View style={styles.stepperRow}>
                                <View style={[styles.stepperBox, { borderColor }]}>
                                    <Pressable onPress={() => adjustHour(-1)} disabled={saving} style={styles.stepBtn} hitSlop={8}>
                                        <ThemedText style={styles.stepBtnText}>−</ThemedText>
                                    </Pressable>
                                    <ThemedText style={styles.stepValue}>
                                        {String(startsAt.getHours()).padStart(2, '0')}h
                                    </ThemedText>
                                    <Pressable onPress={() => adjustHour(1)} disabled={saving} style={styles.stepBtn} hitSlop={8}>
                                        <ThemedText style={styles.stepBtnText}>+</ThemedText>
                                    </Pressable>
                                </View>

                                <ThemedText style={{ fontWeight: '800', opacity: 0.5 }}>:</ThemedText>

                                <View style={[styles.stepperBox, { borderColor }]}>
                                    <Pressable onPress={() => adjustMinute(-15)} disabled={saving} style={styles.stepBtn} hitSlop={8}>
                                        <ThemedText style={styles.stepBtnText}>−</ThemedText>
                                    </Pressable>
                                    <ThemedText style={styles.stepValue}>
                                        {String(startsAt.getMinutes()).padStart(2, '0')}m
                                    </ThemedText>
                                    <Pressable onPress={() => adjustMinute(15)} disabled={saving} style={styles.stepBtn} hitSlop={8}>
                                        <ThemedText style={styles.stepBtnText}>+</ThemedText>
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    </Modal>;
}

const styles = StyleSheet.create({
    plus: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: { maxHeight: '88%', padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    gymOption: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, minHeight: 46, maxWidth: '100%' },
    gymAvatar: { width: 28, height: 28, borderRadius: 14 },
    gymAvatarFallback: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    gymAvatarText: { color: '#fff', fontSize: 12, fontWeight: '800' },
    fieldGroup: { gap: 6 },
    fieldLabel: { fontSize: 13, fontWeight: '600' },
    useGymAddrBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 },
    useGymAddrText: { fontSize: 12, fontWeight: '700' },
    mediaHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    carouselStrip: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 },
    addPhotoTile: { width: 92, height: 92, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 4 },
    thumbWrap: { width: 92, height: 92, borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
    thumbImage: { width: '100%', height: '100%' },
    removeThumbBtn: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' },
    input: { padding: 12, borderRadius: 12, borderWidth: 1, minHeight: 46, maxWidth: '100%' },
    multilineInput: { minHeight: 88 },
    pickerBlock: { gap: 8 },
    dateTimeRow: { flexDirection: 'row', gap: 10 },
    dateTimeField: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    calendarCard: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
    popupOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    popupCard: { width: '100%', maxWidth: 360, borderRadius: 20, borderWidth: 1, padding: 18, gap: 14 },
    popupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    calendarBody: { gap: 8 },
    presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    calendarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    calendarMonthTitle: { fontSize: 14, fontWeight: '700' },
    calNavBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    calNavText: { fontSize: 22, fontWeight: '600', lineHeight: 24 },
    calendarWeekRow: { flexDirection: 'row' },
    calendarWeekday: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
    calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    calendarCell: { width: '14.285%', alignItems: 'center', justifyContent: 'center', paddingVertical: 3 },
    calendarDayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
    chipRow: { gap: 8, paddingVertical: 2 },
    chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, minHeight: 36, justifyContent: 'center' },
    stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    stepperBox: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 12, paddingHorizontal: 6, height: 42 },
    stepBtn: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    stepBtnText: { fontSize: 18, fontWeight: '700' },
    stepValue: { fontSize: 14, fontWeight: '800' },
    publish: { padding: 14, borderRadius: 14, alignItems: 'center', minHeight: 48, justifyContent: 'center' },
    deleteBtn: { padding: 12, borderRadius: 14, borderWidth: 1, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
});
