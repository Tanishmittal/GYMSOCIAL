import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { EventService } from '@/services/event.service';
import { FitnessService } from '@/services/fitness.service';
import { GymService } from '@/services/gym.service';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ArenaTab } from './useArenaPage';

type Props = { userId: string; onCreated: (tab: ArenaTab) => void };
type Gym = { id: string; name: string };

export function ArenaCreate(props: Props) {
    const [open, setOpen] = useState(false);
    const primary = useThemeColor({}, 'primary');
    return <>
        <Pressable accessibilityRole="button" accessibilityLabel="Create in Arena" onPress={() => setOpen(true)}
            style={[styles.plus, { backgroundColor: primary }]}>
            <IconSymbol name="plus" size={24} color="#fff" />
        </Pressable>
        {open && <CreateSheet {...props} close={() => setOpen(false)} />}
    </>;
}

function CreateSheet({ userId, onCreated, close }: Props & { close: () => void }) {
    const [tab, setTab] = useState<ArenaTab>();
    const [gyms, setGyms] = useState<Gym[]>();
    const [failed, setFailed] = useState(false);
    const [attempt, retry] = useState(0);
    const [gymId, selectGym] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [details, setDetails] = useState('');
    const [when, setWhen] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const lock = useRef(false);
    const color = useThemeColor({}, 'text');
    const secondary = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const backgroundColor = useThemeColor({}, 'card');
    const primary = useThemeColor({}, 'primary');
    const insets = useSafeAreaInsets();
    const event = tab === 'events';

    useEffect(() => {
        const controller = new AbortController();
        void (async () => {
            try {
                const result = await GymService.listManagedGymSummaries(userId, controller.signal);
                if (result.error) throw result.error;
                if (!controller.signal.aborted) setGyms(result.data ?? []);
            } catch {
                if (!controller.signal.aborted) setFailed(true);
            }
        })();
        return () => controller.abort();
    }, [userId, attempt]);

    const publish = async () => {
        if (!tab || lock.current) return;
        const name = title.trim();
        if (!name) return setError('Enter a name.');
        const days = Number(when);
        const start = new Date(when.trim().replace(' ', 'T'));
        if (event) {
            if (!gymId) return setError('Select your gym.');
            if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(when) || !(start.getTime() > Date.now()) ||
                start.getDate() !== Number(when.slice(8, 10)) || start.getHours() !== Number(when.slice(11, 13))) {
                return setError('Enter a future local date and time in YYYY-MM-DD HH:mm format.');
            }
        } else if (!/^\d+$/.test(when) || days < 1 || days > 365) {
            return setError('Enter a duration between 1 and 365 days.');
        }
        lock.current = true;
        setSaving(true);
        setError('');
        try {
            const result = event && gymId
                ? await EventService.createEvent(gymId, { title: name, location: details.trim(), startsAt: start.toISOString() })
                : await FitnessService.createChallenge(name, details.trim(), days, gymId);
            if (result.error || !result.data) {
                setError(result.error?.code === '42501'
                    ? 'Check your gym permissions and accept the community guidelines before publishing.'
                    : 'Could not confirm publication. Check Arena before retrying.');
                return;
            }
            close();
            onCreated(tab);
        } catch {
            setError('Could not confirm publication. Check Arena before retrying.');
        } finally {
            lock.current = false;
            setSaving(false);
        }
    };
    const input = [styles.input, { color, borderColor }];
    const options = event ? gyms : [{ id: null, name: 'My profile' }, ...(gyms ?? [])];
    const cancel = () => { if (!lock.current) close(); };
    return <Modal transparent animationType="slide" onRequestClose={cancel}>
        <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <Pressable accessibilityLabel="Dismiss" style={{ flex: 1 }} onPress={cancel} />
            <View style={[styles.sheet, { backgroundColor, paddingBottom: insets.bottom + 16 }]}>
                <View style={styles.row}>
                    <ThemedText type="subtitle">{!tab ? 'Create in Arena' : event ? 'New event' : 'New challenge'}</ThemedText>
                    <Pressable accessibilityRole="button" onPress={cancel} hitSlop={10}><ThemedText>Cancel</ThemedText></Pressable>
                </View>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
                    {!tab && <Pressable accessibilityRole="button" style={styles.action} onPress={() => setTab('challenges')}>
                        <ThemedText type="defaultSemiBold">Create Challenge</ThemedText>
                    </Pressable>}
                    {!tab && !!gyms?.length && <Pressable accessibilityRole="button" style={styles.action} onPress={() => {
                        selectGym(gyms.length === 1 ? gyms[0].id : null);
                        setTab('events');
                    }}>
                        <ThemedText type="defaultSemiBold">Create Event</ThemedText>
                    </Pressable>}
                    {!gyms && (failed ? <Pressable onPress={() => { setFailed(false); retry(n => n + 1); }}>
                        <ThemedText type="link">Couldn’t load your gyms. Retry</ThemedText>
                    </Pressable> : <ThemedText>Checking your gyms…</ThemedText>)}
                    {tab && <>
                        {!!gyms?.length && <>
                            <ThemedText>Publish as</ThemedText>
                            <View style={styles.options}>
                                {options?.map(gym => <Pressable key={gym.id ?? 'personal'} disabled={saving}
                                    accessibilityRole="radio" accessibilityState={{ checked: gym.id === gymId }}
                                    style={[styles.input, { borderColor: gym.id === gymId ? primary : borderColor }]}
                                    onPress={() => selectGym(gym.id)}>
                                    <ThemedText>{gym.id === gymId ? '✓ ' : ''}{gym.name}</ThemedText>
                                </Pressable>)}
                            </View>
                        </>}
                        <TextInput placeholder="Name" accessibilityLabel="Name" placeholderTextColor={secondary} style={input}
                            value={title} onChangeText={setTitle} maxLength={100} editable={!saving} />
                        <TextInput placeholder={event ? 'Location' : 'Description'} accessibilityLabel={event ? 'Location' : 'Description'}
                            placeholderTextColor={secondary} style={input} value={details} onChangeText={setDetails}
                            multiline={!event} maxLength={event ? 100 : 500} editable={!saving} />
                        <ThemedText>{event ? 'Start time · ' + Intl.DateTimeFormat().resolvedOptions().timeZone : 'Duration in days · starts today'}</ThemedText>
                        <TextInput placeholder={event ? 'YYYY-MM-DD HH:mm' : '1–365'} accessibilityLabel={event ? 'Start time' : 'Duration in days'}
                            placeholderTextColor={secondary} style={input} value={when} onChangeText={setWhen}
                            keyboardType={event ? 'default' : 'number-pad'} maxLength={event ? 16 : 3} editable={!saving} />
                        <ThemedText style={{ color: secondary }}>{event ? 'Gym followers will receive an in-app update.' : 'Anyone in Arena can join this challenge.'}</ThemedText>
                        {!!error && <ThemedText accessibilityRole="alert">{error}</ThemedText>}
                        <Pressable accessibilityRole="button" disabled={saving} onPress={publish}
                            style={[styles.publish, { backgroundColor: primary }]}>
                            <ThemedText style={{ color: '#fff', fontWeight: '700' }}>{saving ? 'Publishing…' : event ? 'Publish event' : 'Publish challenge'}</ThemedText>
                        </Pressable>
                    </>}
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    </Modal>;
}

const styles = StyleSheet.create({
    plus: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: { maxHeight: '90%', padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    input: { padding: 12, borderRadius: 12, borderWidth: 1, minHeight: 46, maxWidth: '100%' },
    action: { minHeight: 48, justifyContent: 'center' },
    publish: { padding: 14, borderRadius: 14, alignItems: 'center' },
});
