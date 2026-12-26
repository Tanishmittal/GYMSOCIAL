import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { EventService } from '@/services/event.service';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

interface GymEvent {
    id: string;
    title: string;
    starts_at: string;
    ends_at?: string | null;
    location?: string | null;
}

function localTime(date: Date) {
    const part = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())} ${part(date.getHours())}:${part(date.getMinutes())}`;
}

export function GymEvents({ gymId, isOwner, address }: { gymId: string; isOwner: boolean; address?: string }) {
    const router = useRouter();
    const color = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondary = useThemeColor({}, 'secondary');
    const [events, setEvents] = useState<GymEvent[]>([]);
    const [revision, setRevision] = useState(0);
    const [failed, setFailed] = useState(false);
    const [draft, setDraft] = useState<{ event: GymEvent; title: string; start: string; location: string }>();
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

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

    const edit = (event: GymEvent) => {
        setError('');
        setDraft({ event, title: event.title, start: localTime(new Date(event.starts_at)),
            location: event?.location ?? (address === 'Unknown Location' ? '' : address ?? '') });
    };
    const save = async () => {
        if (!draft || saving || !isOwner) return;
        const title = draft.title.trim();
        const start = new Date(draft.start.trim().replace(' ', 'T'));
        if (!title) return setError('Enter an event name.');
        if (!Number.isFinite(start.getTime()) || localTime(start) !== draft.start.trim() || start.getTime() <= Date.now()) {
            return setError('Enter a future local date and time in YYYY-MM-DD HH:mm format.');
        }
        const event = draft.event;
        const duration = event?.ends_at ? Date.parse(event.ends_at) - Date.parse(event.starts_at) : 0;
        const fields = { title, startsAt: start.toISOString(), location: draft.location.trim(),
            endsAt: duration > 0 ? new Date(start.getTime() + duration).toISOString() : undefined };
        setSaving(true);
        try {
            const result = await EventService.updateEvent(event.id, fields);
            if (result.error || !result.data) throw result.error;
            setDraft(undefined);
            setRevision(v => v + 1);
        } catch {
            setError('Could not confirm the event. Check the event list before trying again.');
            setRevision(v => v + 1);
        } finally {
            setSaving(false);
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
            {isOwner && draft && <>
                {(['title', 'start', 'location'] as const).map(field => {
                    const label = field === 'title' ? 'Event name' : field === 'start' ? 'YYYY-MM-DD HH:mm' : 'Location';
                    return <TextInput key={field} value={draft[field]} accessibilityLabel={label} placeholder={label}
                        placeholderTextColor={secondary} editable={!saving} maxLength={field === 'start' ? 16 : 100}
                        style={[styles.input, { color, borderColor }]}
                        onChangeText={value => { setError(''); setDraft({ ...draft, [field]: value }); }} />;
                })}
                <ThemedText style={{ color: secondary }}>Use your local time ({Intl.DateTimeFormat().resolvedOptions().timeZone}). Followers will receive an in-app update.</ThemedText>
                {!!error && <ThemedText accessibilityRole="alert">{error}</ThemedText>}
                <View style={styles.row}>
                    <Pressable accessibilityRole="button" style={styles.button} disabled={saving} onPress={() => setDraft(undefined)}>
                        <ThemedText>Cancel</ThemedText>
                    </Pressable>
                    <Pressable accessibilityRole="button" style={styles.button} disabled={saving} onPress={save}>
                        <ThemedText type="link">{saving ? 'Saving…' : 'Save changes'}</ThemedText>
                    </Pressable>
                </View>
            </>}
            {events.map(event => <View style={styles.row} key={event.id}>
                <Pressable accessibilityRole="button" style={{ flex: 1 }}
                    onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}>
                    <ThemedText type="defaultSemiBold">{event.title}</ThemedText>
                    <ThemedText style={{ color: secondary }}>{new Date(event.starts_at).toLocaleString()}</ThemedText>
                </Pressable>
                {isOwner && !draft && <Pressable accessibilityRole="button" style={styles.button}
                    accessibilityLabel={`Edit ${event.title}`} onPress={() => edit(event)}>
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
