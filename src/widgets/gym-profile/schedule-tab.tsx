import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { EventService } from '@/services/event.service';
import { GymService } from '@/services/gym.service';
import React, { useEffect, useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface ScheduleTabProps {
    gymId: string;
    isOwner: boolean;
}

export function ScheduleTab({ gymId, isOwner }: ScheduleTabProps) {
    const [classes, setClasses] = useState<any[]>([]);
    const [events, setEvents] = useState<any[]>([]);

    const [classForm, setClassForm] = useState({ id: null as string | null, name: '', time: '' });
    const [showClassForm, setShowClassForm] = useState(false);
    const [eventForm, setEventForm] = useState({ id: null as string | null, title: '', date: '' });
    const [showEventForm, setShowEventForm] = useState(false);

    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#F04438';

    useEffect(() => {
        const loadSchedule = async () => {
            const [clsRes, evtRes] = await Promise.all([
                GymService.getClassSchedule(gymId),
                EventService.getUpcomingEvents(gymId, 50)
            ]);
            if (!clsRes.error) setClasses(clsRes.data || []);
            if (!evtRes.error) setEvents(evtRes.data || []);
        };
        loadSchedule();
    }, [gymId]);

    const timeToISO = (time: string) => {
        let hours = 9, minutes = 0;
        const m = time.trim().match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
        if (m) {
            let h = parseInt(m[1], 10);
            if (m[3] && /pm/i.test(m[3]) && h < 12) h += 12;
            if (m[3] && /am/i.test(m[3]) && h === 12) h = 0;
            hours = h;
            minutes = m[2] ? parseInt(m[2], 10) : 0;
        }
        const d = new Date();
        d.setHours(hours, minutes, 0, 0);
        return d.toISOString();
    };

    const dateToISO = (date: string) => {
        const parsed = new Date(date);
        if (!isNaN(parsed.getTime())) return parsed.toISOString();
        return new Date(Date.now() + 7 * 86400000).toISOString();
    };

    const formatTime = (iso: string) => {
        const d = new Date(iso);
        return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    };

    const formatDate = (iso: string) => {
        const d = new Date(iso);
        return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    };

    // Classes
    const saveClass = async () => {
        if (!classForm.name || !classForm.time) return;
        const startTime = timeToISO(classForm.time);
        if (classForm.id) {
            const { error } = await GymService.updateGymClass(classForm.id, { name: classForm.name, startTime });
            if (!error) {
                setClasses(prev => prev.map(c => c.id === classForm.id ? { ...c, name: classForm.name, start_time: startTime } : c));
            }
        } else {
            const { data: created, error } = await GymService.addGymClass(gymId, { name: classForm.name, startTime, durationMinutes: 60, capacity: 20 });
            if (!error && created) {
                setClasses(prev => [...prev, created]);
            }
        }
        setShowClassForm(false);
        setClassForm({ id: null, name: '', time: '' });
    };

    const deleteClass = async (id: string) => {
        await GymService.deleteGymClass(id);
        setClasses(prev => prev.filter(c => c.id !== id));
    };

    // Events
    const saveEvent = async () => {
        if (!eventForm.title || !eventForm.date) return;
        const startsAt = dateToISO(eventForm.date);
        if (eventForm.id) {
            const { error } = await EventService.updateEvent(eventForm.id, { title: eventForm.title, startsAt });
            if (!error) {
                setEvents(prev => prev.map(e => e.id === eventForm.id ? { ...e, title: eventForm.title, starts_at: startsAt } : e));
            }
        } else {
            const { data: created, error } = await EventService.createEvent(gymId, { title: eventForm.title, startsAt });
            if (!error && created) {
                setEvents(prev => [...prev, created]);
            }
        }
        setShowEventForm(false);
        setEventForm({ id: null, title: '', date: '' });
    };

    const deleteEvent = async (id: string) => {
        await EventService.deleteEvent(id);
        setEvents(prev => prev.filter(e => e.id !== id));
    };

    return (
        <View style={styles.tabContent}>
            <View style={{ gap: 24 }}>
                {/* Classes */}
                <View>
                    <View style={styles.headerRow}>
                        <ThemedText style={styles.categoryTitle}>Classes ({classes.length})</ThemedText>
                        {isOwner && (
                            <TouchableOpacity onPress={() => { setClassForm({ id: null, name: '', time: '' }); setShowClassForm(true); }}>
                                <ThemedText style={{ color: primaryColor, fontSize: 12, fontWeight: '600' }}>Add Class</ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>
                    {classes.length > 0 ? (
                        <View style={{ gap: 8 }}>
                            {classes.map((c: any) => (
                                <View key={c.id} style={[styles.itemRow, { backgroundColor: cardBg, borderColor: border }]}>
                                    <View style={{ flex: 1 }}>
                                        <ThemedText style={{ fontWeight: '600', fontSize: 14 }}>{c.name || 'Class'}</ThemedText>
                                        <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                            {`${formatTime(c.start_time)} · ${c.duration_minutes || 60} min`}
                                        </ThemedText>
                                    </View>
                                    {isOwner && (
                                        <View style={{ flexDirection: 'row', gap: 12 }}>
                                            <TouchableOpacity onPress={() => { setClassForm({ id: c.id, name: c.name || '', time: formatTime(c.start_time) }); setShowClassForm(true); }}>
                                                <IconSymbol name="pencil" size={16} color={primaryColor} />
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => deleteClass(c.id)}>
                                                <IconSymbol name="trash" size={16} color={errorColor} />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No classes scheduled yet.</ThemedText>
                    )}
                    {isOwner && showClassForm && (
                        <View style={[styles.miniForm, { backgroundColor: cardBg, borderColor: border }]}>
                            <ThemedText style={styles.miniFormTitle}>{classForm.id ? 'Edit Class' : 'Add Class'}</ThemedText>
                            <TextInput
                                style={[styles.miniInput, { color: textColor, borderColor: border }]}
                                placeholder="Class name (e.g. Yoga)"
                                placeholderTextColor={secondaryText}
                                value={classForm.name}
                                onChangeText={t => setClassForm(prev => ({ ...prev, name: t }))}
                            />
                            <TextInput
                                style={[styles.miniInput, { color: textColor, borderColor: border }]}
                                placeholder="Time (e.g. 6:00 AM)"
                                placeholderTextColor={secondaryText}
                                value={classForm.time}
                                onChangeText={t => setClassForm(prev => ({ ...prev, time: t }))}
                            />
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                                <TouchableOpacity onPress={() => setShowClassForm(false)}><ThemedText style={{ color: secondaryText }}>Cancel</ThemedText></TouchableOpacity>
                                <TouchableOpacity onPress={saveClass}><ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Save</ThemedText></TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>

                {/* Events */}
                <View>
                    <View style={styles.headerRow}>
                        <ThemedText style={styles.categoryTitle}>Events ({events.length})</ThemedText>
                        {isOwner && (
                            <TouchableOpacity onPress={() => { setEventForm({ id: null, title: '', date: '' }); setShowEventForm(true); }}>
                                <ThemedText style={{ color: primaryColor, fontSize: 12, fontWeight: '600' }}>Add Event</ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>
                    {events.length > 0 ? (
                        <View style={{ gap: 8 }}>
                            {events.map((e: any) => (
                                <View key={e.id} style={[styles.itemRow, { backgroundColor: cardBg, borderColor: border }]}>
                                    <View style={{ flex: 1 }}>
                                        <ThemedText style={{ fontWeight: '600', fontSize: 14 }}>{e.title || 'Event'}</ThemedText>
                                        <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                            {`${formatDate(e.starts_at)} · ${formatTime(e.starts_at)}`}
                                        </ThemedText>
                                    </View>
                                    {isOwner && (
                                        <View style={{ flexDirection: 'row', gap: 12 }}>
                                            <TouchableOpacity onPress={() => { setEventForm({ id: e.id, title: e.title || '', date: formatDate(e.starts_at) }); setShowEventForm(true); }}>
                                                <IconSymbol name="pencil" size={16} color={primaryColor} />
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => deleteEvent(e.id)}>
                                                <IconSymbol name="trash" size={16} color={errorColor} />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No events scheduled yet.</ThemedText>
                    )}
                    {isOwner && showEventForm && (
                        <View style={[styles.miniForm, { backgroundColor: cardBg, borderColor: border }]}>
                            <ThemedText style={styles.miniFormTitle}>{eventForm.id ? 'Edit Event' : 'Add Event'}</ThemedText>
                            <TextInput
                                style={[styles.miniInput, { color: textColor, borderColor: border }]}
                                placeholder="Event title (e.g. Summer Meetup)"
                                placeholderTextColor={secondaryText}
                                value={eventForm.title}
                                onChangeText={t => setEventForm(prev => ({ ...prev, title: t }))}
                            />
                            <TextInput
                                style={[styles.miniInput, { color: textColor, borderColor: border }]}
                                placeholder="Date (e.g. Aug 30, 2026)"
                                placeholderTextColor={secondaryText}
                                value={eventForm.date}
                                onChangeText={t => setEventForm(prev => ({ ...prev, date: t }))}
                            />
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                                <TouchableOpacity onPress={() => setShowEventForm(false)}><ThemedText style={{ color: secondaryText }}>Cancel</ThemedText></TouchableOpacity>
                                <TouchableOpacity onPress={saveEvent}><ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Save</ThemedText></TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    tabContent: {
        paddingTop: 24,
        minHeight: 250,
        marginHorizontal: 12,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    categoryTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 12,
        color: '#667085',
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
    },
    miniForm: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginTop: 12,
        gap: 10,
    },
    miniFormTitle: {
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 4,
    },
    miniInput: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
    },
});
