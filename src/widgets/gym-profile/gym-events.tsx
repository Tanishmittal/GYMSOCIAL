import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { EditableEvent, EventFormModal } from '@/pages/events/EventsCreate';
import { useAuth } from '@/services/auth-context';
import { EventService } from '@/services/event.service';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

interface GymEvent {
    id: string;
    title: string;
    starts_at: string;
    ends_at?: string | null;
    location?: string | null;
}

export function GymEvents({ gymId, isOwner, address }: { gymId: string; isOwner: boolean; address?: string }) {
    const router = useRouter();
    const { user } = useAuth();
    const borderColor = useThemeColor({}, 'border');
    const secondary = useThemeColor({}, 'secondary');
    const [events, setEvents] = useState<GymEvent[]>([]);
    const [revision, setRevision] = useState(0);
    const [failed, setFailed] = useState(false);
    const [draft, setDraft] = useState<EditableEvent | null>(null);
    const [editError, setEditError] = useState(false);

    const focused = useIsFocused();
    useEffect(() => {
        if (!focused) return;
        let active = true;
        void EventService.getUpcomingEvents(gymId).then(result => {
            if (!active) return;
            setFailed(Boolean(result.error));
            if (!result.error) setEvents(result.data ?? []);
        }).catch(() => { if (active) setFailed(true); });
        return () => { active = false; };
    }, [focused, gymId, revision]);

    const edit = async (event: GymEvent) => {
        setEditError(false);
        try {
            const result = await EventService.getEvent(event.id, user?.id);
            if (result.error || !result.data) throw result.error;
            setDraft(result.data);
        } catch {
            setEditError(true);
        }
    };
    if (!events.length && !failed) return null;
    return (
        <View style={[styles.section, { borderColor }]}>
            <View style={styles.row}>
                <ThemedText type="defaultSemiBold">Upcoming events</ThemedText>
            </View>
            {failed && <Pressable accessibilityRole="button" onPress={() => setRevision(v => v + 1)}>
                <ThemedText>Could not load events. Tap to retry.</ThemedText>
            </Pressable>}
            {editError && <ThemedText accessibilityRole="alert">Could not open the event editor. Try again.</ThemedText>}
            {isOwner && draft && user && <EventFormModal userId={user.id} event={draft}
                close={() => setDraft(null)} onSaved={() => setRevision(v => v + 1)} />}
            {events.map(event => <View style={styles.row} key={event.id}>
                <Pressable accessibilityRole="button" style={{ flex: 1 }}
                    onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}>
                    <ThemedText type="defaultSemiBold">{event.title}</ThemedText>
                    <ThemedText style={{ color: secondary }}>{new Date(event.starts_at).toLocaleString()}</ThemedText>
                </Pressable>
                {isOwner && !!user && <Pressable accessibilityRole="button" style={styles.button}
                    accessibilityLabel={`Edit ${event.title}`} onPress={() => void edit(event)}>
                    <ThemedText type="link">Edit</ThemedText>
                </Pressable>}
            </View>)}
        </View>
    );
}

const styles = StyleSheet.create({
    section: { marginHorizontal: 14, paddingVertical: 12, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    input: { borderWidth: 1, borderRadius: 10, padding: 12, minHeight: 46 },
    button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
});
