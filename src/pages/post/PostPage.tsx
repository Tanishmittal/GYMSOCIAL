import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { PostPersonTag } from '@/types';
import { ScreenHeader } from '@/widgets/headers';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { usePostPage } from './usePostPage';

type PersonOption = PostPersonTag & { avatar?: string };

function toPersonOption(person: { id: string; username: string | null; full_name: string | null; avatar_url: string | null }): PersonOption {
    return {
        id: person.id,
        name: person.full_name || (person.username ? `@${person.username}` : 'User'),
        avatar: person.avatar_url ?? undefined,
    };
}

const SettingRow = ({ icon, title, value, onPress }: { icon: React.ComponentProps<typeof IconSymbol>['name']; title: string; value?: string; onPress: () => void }) => {
    const border = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');
    return (
        <TouchableOpacity
            style={[styles.settingRow, { borderBottomColor: border }]}
            onPress={onPress}
        >
            <View style={styles.settingLeft}>
                <View style={[styles.settingIcon, { backgroundColor: primaryColor + '10' }]}>
                    <IconSymbol name={icon} size={20} color={primaryColor} />
                </View>
                <ThemedText style={styles.settingTitle}>{title}</ThemedText>
            </View>
            <View style={styles.settingRight}>
                {value && <ThemedText style={[styles.settingValue, { color: secondaryColor }]}>{value}</ThemedText>}
                <IconSymbol name="chevron.right" size={16} color={secondaryColor} />
            </View>
        </TouchableOpacity>
    );
};

export function PostPage() {
    const router = useRouter();
    const { bottom } = useSafeAreaInsets();
    const background = useThemeColor({}, 'background');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const {
        caption,
        setCaption,
        image,
        setImage,
        postError,
        location,
        setLocation,
        pickImage,
        takePhoto,
        handleSave,
        isLoading,
        uploadProgress,
        isSuccess,
        setIsSuccess,
        canPublish,
        myGyms,
        selectedGymId,
        setSelectedGymId
    } = usePostPage();

    const { user } = useAuth();

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const surfaceColor = useThemeColor({}, 'card');
    const primaryColor = useThemeColor({}, 'primary');

    const [showLocationInput, setShowLocationInput] = useState(false);
    const [showPeopleInput, setShowPeopleInput] = useState(false);
    const [peopleTags, setPeopleTags] = useState<PersonOption[]>([]);
    const [draftTags, setDraftTags] = useState<PersonOption[]>([]);
    const [suggestedPeople, setSuggestedPeople] = useState<PersonOption[]>([]);
    const [peopleQuery, setPeopleQuery] = useState('');
    const [peopleSearch, setPeopleSearch] = useState<{ query: string; results: PersonOption[]; failed: boolean } | null>(null);
    const [isIdentityModalVisible, setIsIdentityModalVisible] = useState(false);
    const query = peopleQuery.replace(/[^\p{L}\p{N}_. -]/gu, '').trim();
    const userId = user?.id;
    const [personalProfile, setPersonalProfile] = useState<{ id: string; fullName: string; username: string; avatarUrl: string } | null>(null);
    useFocusEffect(useCallback(() => {
        if (!userId) return;
        let active = true;
        ProfileService.getProfileDetails(userId).then(({ data }) => {
            if (active) setPersonalProfile(data ?? null);
        }).catch(() => {
            if (active) setPersonalProfile(null);
        });
        return () => { active = false; };
    }, [userId]));
    useEffect(() => {
        if (!showPeopleInput || !userId) return;
        let active = true;
        ProfileService.getSuggestedTagPeople(userId).then(({ data, error }) => {
            if (active && !error) setSuggestedPeople(data.map(toPersonOption));
        }).catch(() => {});
        return () => { active = false; };
    }, [showPeopleInput, userId]);
    useEffect(() => {
        if (!showPeopleInput || !userId || query.length < 2) return;
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const { data, error } = await ProfileService.searchUsers(query, userId, 10);
                if (active) setPeopleSearch({
                    query,
                    failed: Boolean(error),
                    results: data.map(toPersonOption),
                });
            } catch {
                if (active) setPeopleSearch({ query, failed: true, results: [] });
            }
        }, 250);
        return () => { active = false; clearTimeout(timer); };
    }, [query, showPeopleInput, userId]);

    const profile = personalProfile?.id === userId ? personalProfile : null;
    const personalIdentity = {
        id: null,
        name: profile?.fullName || 'Personal profile',
        avatar: profile?.avatarUrl,
        subtitle: profile?.username ? `@${profile.username}` : 'Personal account',
    };
    const identities = [
        personalIdentity,
        ...myGyms.map(gym => ({
            id: gym.id,
            name: gym.name,
            avatar: gym.config?.logoUrl || gym.image_url,
            subtitle: 'Gym profile',
        })),
    ];
    const postingIdentity = identities.find(identity => identity.id === selectedGymId) ?? personalIdentity;
    const { name: displayName, avatar: displayAvatar } = postingIdentity;
    const unselected = (people: PersonOption[]) => people.filter(person => !draftTags.some(tag => tag.id === person.id));
    const suggestions = unselected(suggestedPeople);
    const personIdentity = (person: PersonOption) => (
        <View style={styles.tagIdentity}>
            <Avatar source={person.avatar} name={person.name} size={32} />
            <ThemedText style={{ flex: 1 }} numberOfLines={1}>{person.name}</ThemedText>
        </View>
    );
    const personOption = (person: PersonOption) => (
        <Pressable key={person.id} accessibilityRole="button" accessibilityLabel={`Tag ${person.name}`}
            style={styles.tagOption} onPress={() => {
                setDraftTags(tags => tags.length < 10 && !tags.some(tag => tag.id === person.id) ? [...tags, person] : tags);
                setPeopleQuery('');
            }}>
            {personIdentity(person)}
            <IconSymbol name="plus" size={16} color={secondaryColor} />
        </Pressable>
    );

    return (
        <View style={{ flex: 1, backgroundColor: background }}>
            <ScreenHeader
                title={selectedGymId ? 'Gym update' : 'New Post'}
                leftAction="close"
                rightAccessory={myGyms.length > 0 ? (
                        <Pressable
                            style={[styles.identityPill, { backgroundColor: surfaceColor, borderColor: border }]}
                            accessibilityRole="button"
                            accessibilityLabel={`Posting as ${displayName}. Change posting identity`}
                            disabled={isLoading}
                            onPress={() => setIsIdentityModalVisible(true)}
                        >
                            <ThemedText style={styles.pillLabel} numberOfLines={1}>Posting as</ThemedText>
                            <Avatar source={displayAvatar} name={displayName} size={28} />
                            <IconSymbol name="chevron.down" size={14} color={secondaryColor} />
                        </Pressable>
                ) : null}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    style={styles.container}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {selectedGymId && (
                        <ThemedText type="defaultSemiBold" style={{ marginHorizontal: 20, marginBottom: 12 }}>
                            {postingIdentity.id ? 'Posting as ' + displayName : 'Confirming gym profile…'}
                        </ThemedText>
                    )}
                    {/* Media Selection Area */}
                    <View style={styles.mediaContainer}>
                        {image ? (
                            <View style={[styles.previewWrapper, { backgroundColor: badgeBg }]}>
                                <Image source={{ uri: image }} style={styles.previewImage} />
                                <View style={styles.mediaOverlay}>
                                    <Pressable style={styles.mediaActionBtn} onPress={pickImage}>
                                        <IconSymbol name="photo.on.rectangle.angled" size={18} color="#fff" />
                                        <ThemedText style={styles.mediaActionText}>Change</ThemedText>
                                    </Pressable>
                                    <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" style={[styles.mediaActionBtn, styles.dangerBtn]} onPress={() => setImage(null)}>
                                        <IconSymbol name="trash.fill" size={18} color="#fff" />
                                    </Pressable>
                                </View>
                            </View>
                        ) : (
                            <View style={[styles.placeholderContainer, { backgroundColor: cardBg, borderColor: border }]}>
                                <View style={[styles.plusCircle, { backgroundColor: accentColor }]}>
                                    <IconSymbol name="plus" size={32} color="#fff" />
                                </View>
                                <ThemedText style={styles.placeholderTitle}>{selectedGymId ? 'Add a photo (optional)' : 'Add a photo'}</ThemedText>

                                <View style={styles.mediaOptions}>
                                    <Pressable style={[styles.miniAction, { backgroundColor: cardBg }]} onPress={pickImage}>
                                        <IconSymbol name="photo.fill" size={16} color={accentColor} />
                                        <ThemedText style={styles.miniActionText}>Gallery</ThemedText>
                                    </Pressable>
                                    <Pressable style={[styles.miniAction, { backgroundColor: cardBg }]} onPress={takePhoto}>
                                        <IconSymbol name="camera.fill" size={16} color={accentColor} />
                                        <ThemedText style={styles.miniActionText}>Camera</ThemedText>
                                    </Pressable>
                                </View>
                            </View>
                        )}
                    </View>

                    {postError && (
                        <ThemedText accessibilityRole="alert" style={{ color: '#B42318', marginHorizontal: 20, marginBottom: 12 }}>
                            {postError}
                        </ThemedText>
                    )}

                    {/* Caption Section */}
                    <View style={[styles.captionSection, { borderColor: border, backgroundColor: cardBg }]}>
                        <TextInput
                            style={[styles.captionInput, { color: textColor }]}
                            placeholder={selectedGymId ? 'Share an announcement with your followers…' : 'Write a caption…'}
                            accessibilityLabel="Caption"
                            placeholderTextColor={secondaryColor}
                            multiline
                            value={caption}
                            onChangeText={setCaption}
                            editable={!isLoading}
                        />
                    </View>

                    {/* Settings List */}
                    <View style={[styles.settingsSection, { borderColor: border, backgroundColor: cardBg }]}>
                        <SettingRow
                            icon="location.fill"
                            title="Add Location"
                            value={location}
                            onPress={() => setShowLocationInput(!showLocationInput)}
                        />

                        {showLocationInput && (
                            <View style={[styles.inlineInput, { borderBottomColor: border }]}>
                                <TextInput
                                    style={[styles.smallInput, { color: textColor }]}
                                    placeholder="Where are you? (e.g. Golds Gym)"
                                    placeholderTextColor={secondaryColor}
                                    value={location}
                                    onChangeText={setLocation}
                                    autoFocus
                                />
                            </View>
                        )}

                        <SettingRow
                            icon="person.2.fill"
                            title="Tag People"
                            value={peopleTags.length ? String(peopleTags.length) : undefined}
                            onPress={() => {
                                setDraftTags(peopleTags);
                                setPeopleQuery('');
                                setPeopleSearch(null);
                                setSuggestedPeople([]);
                                setShowPeopleInput(true);
                            }}
                        />

                        {peopleTags.length > 0 && (
                            <View style={styles.tagChips}>
                                {peopleTags.map(person => (
                                    <Pressable key={person.id} style={[styles.tagChip, { backgroundColor: badgeBg }]}
                                        accessibilityRole="button" accessibilityLabel={`Remove tag for ${person.name}`}
                                        onPress={() => setPeopleTags(tags => tags.filter(tag => tag.id !== person.id))}>
                                        <ThemedText>{person.name}</ThemedText>
                                        <IconSymbol name="xmark" size={14} color={secondaryColor} />
                                    </Pressable>
                                ))}
                            </View>
                        )}
                    </View>
                </ScrollView>
                <View style={[styles.publishFooter, { backgroundColor: cardBg, borderTopColor: border, paddingBottom: Math.max(bottom, 12) }]}>
                    <Pressable
                        style={[styles.publishButton, { backgroundColor: isLoading || !canPublish ? badgeBg : primaryColor }]}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isLoading || !canPublish, busy: isLoading }}
                        disabled={isLoading || !canPublish}
                        onPress={() => handleSave(peopleTags.map(person => person.id))}
                    >
                        {isLoading && <ActivityIndicator size="small" color={secondaryColor} />}
                        <ThemedText style={[styles.publishLabel, { color: isLoading || !canPublish ? secondaryColor : background }]}>
                            {isLoading ? (image && uploadProgress < 0.5 ? 'Uploading photo…' : 'Publishing…') : selectedGymId ? 'Share gym update' : 'Share Post'}
                        </ThemedText>
                    </Pressable>
                </View>
            </KeyboardAvoidingView>

            {/* Success Overlay */}
            {isSuccess && (
                <View style={[StyleSheet.absoluteFill, styles.successWrapper]}>
                    <View style={[styles.successCard, { backgroundColor: cardBg, borderColor: border }]}>
                        <View style={[styles.successIconContainer, { backgroundColor: accentColor }]}>
                            <IconSymbol name="checkmark" size={40} color="#fff" />
                        </View>
                        <ThemedText type="title" style={styles.successTitle}>Post Shared!</ThemedText>
                        <Pressable
                            style={[styles.doneButton, { backgroundColor: accentColor }]}
                            onPress={() => {
                                setIsSuccess(false);
                                router.push('/(tabs)');
                            }}
                        >
                            <ThemedText style={styles.doneButtonText}>Done</ThemedText>
                        </Pressable>
                    </View>
                </View>
            )}

            <Modal visible={showPeopleInput} animationType="slide" transparent onRequestClose={() => setShowPeopleInput(false)}>
                <KeyboardAvoidingView style={styles.peopleOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowPeopleInput(false)} accessible={false} />
                    <View style={[styles.peopleSheet, { backgroundColor: cardBg, paddingBottom: Math.max(bottom, 16) }]} accessibilityViewIsModal>
                        <View style={styles.peopleHeader}>
                            <Pressable accessibilityRole="button" onPress={() => setShowPeopleInput(false)} hitSlop={8}>
                                <ThemedText style={{ color: secondaryColor }}>Cancel</ThemedText>
                            </Pressable>
                            <ThemedText accessibilityRole="header" style={styles.peopleTitle}>Tag People</ThemedText>
                            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => {
                                setPeopleTags(draftTags);
                                setShowPeopleInput(false);
                            }}>
                                <ThemedText style={{ fontWeight: '700', color: primaryColor }}>Done</ThemedText>
                            </Pressable>
                        </View>
                        <ScrollView keyboardShouldPersistTaps="handled">
                            <TextInput
                                style={[styles.smallInput, { color: textColor }]}
                                placeholder="Search name or username"
                                placeholderTextColor={secondaryColor}
                                value={peopleQuery}
                                onChangeText={setPeopleQuery}
                                autoFocus
                                autoCapitalize="none"
                                accessibilityLabel="Search for people to tag"
                            />
                            {draftTags.map(person => (
                                <Pressable key={person.id} accessibilityRole="button" accessibilityLabel={`Remove tag for ${person.name}`}
                                    style={styles.tagOption} onPress={() => setDraftTags(tags => tags.filter(tag => tag.id !== person.id))}>
                                    {personIdentity(person)}
                                    <IconSymbol name="xmark" size={16} color={secondaryColor} />
                                </Pressable>
                            ))}
                            {draftTags.length >= 10 ? <ThemedText>You can tag up to 10 people.</ThemedText> : query.length >= 2 && (
                                peopleSearch?.query !== query ? <ActivityIndicator color={primaryColor} />
                                    : peopleSearch.failed ? <ThemedText accessibilityRole="alert">Could not search for people.</ThemedText>
                                        : peopleSearch.results.length === 0 ? <ThemedText>No matching profiles.</ThemedText>
                                            : unselected(peopleSearch.results).map(personOption)
                            )}
                            {!peopleQuery.trim() && draftTags.length < 10 && suggestions.length > 0 && (
                                <>
                                    <ThemedText accessibilityRole="header" style={styles.suggestionsTitle}>Suggested people</ThemedText>
                                    {suggestions.map(personOption)}
                                </>
                            )}

                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <Modal
                visible={isIdentityModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setIsIdentityModalVisible(false)}
            >
                <View style={styles.peopleOverlay}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsIdentityModalVisible(false)} accessible={false} />
                    <View style={[styles.identitySheet, { backgroundColor: cardBg, paddingBottom: Math.max(bottom, 16) }]} accessibilityViewIsModal>
                        <View style={[styles.identityHeader, { borderColor: border }]}>
                            <ThemedText accessibilityRole="header" style={styles.peopleTitle}>Posting as</ThemedText>
                            <Pressable style={styles.identityClose} accessibilityRole="button" accessibilityLabel="Close identity picker"
                                onPress={() => setIsIdentityModalVisible(false)}>
                                <IconSymbol name="xmark" size={20} color={secondaryColor} />
                            </Pressable>
                        </View>
                        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.identityList}>
                            {identities.map(identity => {
                                const selected = identity.id === postingIdentity.id;
                                return (
                                    <Pressable
                                        key={identity.id ?? 'personal'}
                                        style={[styles.identityItem, { borderColor: selected ? primaryColor : border, backgroundColor: selected ? badgeBg : cardBg }]}
                                        accessibilityRole="radio"
                                        accessibilityState={{ checked: selected }}
                                        onPress={() => {
                                            setSelectedGymId(identity.id);
                                            setIsIdentityModalVisible(false);
                                        }}
                                    >
                                        <Avatar source={identity.avatar} name={identity.name} size={40} />
                                        <View style={styles.identityText}>
                                            <ThemedText style={styles.identityItemName} numberOfLines={1}>{identity.name}</ThemedText>
                                            <ThemedText style={[styles.identitySubtitle, { color: secondaryColor }]} numberOfLines={1}>{identity.subtitle}</ThemedText>
                                        </View>
                                        {selected && <IconSymbol name="checkmark" size={20} color={primaryColor} />}
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    peopleOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.45)',
    },
    peopleSheet: {
        height: '70%',
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 18,
        gap: 12,
    },
    peopleHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 44,
    },
    peopleTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    tagChips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        paddingVertical: 12,
    },
    tagChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        minHeight: 36,
        borderRadius: 18,
    },
    tagOption: {
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    tagIdentity: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginRight: 12,
    },
    suggestionsTitle: {
        marginTop: 12,
        fontWeight: '700',
    },
    container: {
        flex: 1,
    },
    content: {
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
        paddingHorizontal: 16,
        paddingVertical: 16,
        gap: 14,
    },
    mediaContainer: {
        width: '100%',
        height: 260,
    },
    previewWrapper: {
        flex: 1,
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
    },
    mediaOverlay: {
        position: 'absolute',
        bottom: 12,
        left: 12,
        right: 12,
        flexDirection: 'row',
        gap: 8,
    },
    mediaActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
    },
    dangerBtn: {
        backgroundColor: 'rgba(255,59,48,0.7)',
        paddingHorizontal: 12,
    },
    mediaActionText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    placeholderContainer: {
        flex: 1,
        borderRadius: 20,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    plusCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    placeholderTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 8,
    },
    mediaOptions: {
        flexDirection: 'row',
        gap: 12,
    },
    miniAction: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        gap: 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    miniActionText: {
        fontSize: 14,
        fontWeight: '600',
    },
    captionSection: {
        flexDirection: 'row',
        padding: 14,
        borderWidth: 1,
        borderRadius: 16,
    },
    captionInput: {
        flex: 1,
        fontSize: 16,
        paddingTop: 8,
        lineHeight: 22,
        minHeight: 100,
    },
    settingsSection: {
        paddingHorizontal: 14,
        borderWidth: 1,
        borderRadius: 16,
    },
    publishFooter: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    publishButton: {
        width: '100%',
        maxWidth: 568,
        alignSelf: 'center',
        minHeight: 50,
        borderRadius: 14,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    publishLabel: {
        fontSize: 15,
        fontWeight: '700',
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    settingIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '500',
    },
    settingRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    settingValue: {
        fontSize: 14,
    },
    inlineInput: {
        paddingVertical: 12,
        paddingLeft: 48,
        borderBottomWidth: 1,
    },
    smallInput: {
        fontSize: 15,
        padding: 0,
    },
    successWrapper: {
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        zIndex: 1000,
    },
    successCard: {
        width: '100%',
        maxWidth: 340,
        padding: 32,
        borderRadius: 24,
        alignItems: 'center',
        borderWidth: 1,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.2,
                shadowRadius: 20,
            },
            android: {
                elevation: 10,
            },
        }),
    },
    successIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 24,
        fontWeight: '900',
        marginBottom: 8,
        textAlign: 'center',
    },
    doneButton: {
        width: '100%',
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    doneButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    identityWrapper: {
        alignItems: 'center',
        gap: 8,
    },
    identitySelector: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        gap: 4,
    },
    identityName: {
        fontSize: 12,
        fontWeight: '600',
    },
    identityPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        minHeight: 44,
        borderRadius: 30,
        borderWidth: 1,
        gap: 6,
        maxWidth: 148,
    },
    pillLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    identitySheet: {
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '80%',
    },
    identityHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 8,
        alignItems: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    identityClose: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    identityList: {
        padding: 16,
        gap: 8,
    },
    identityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
        borderWidth: 1,
        borderRadius: 14,
    },
    identityText: {
        flex: 1,
    },
    identitySubtitle: {
        fontSize: 12,
    },
    identityItemName: {
        fontSize: 16,
        fontWeight: '500',
    },
});
