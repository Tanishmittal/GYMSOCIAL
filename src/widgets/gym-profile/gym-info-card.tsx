import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { Avatar } from '@/elements/avatar';
import { IconSymbol, type IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

interface GymInfoCardProps {
    name: string;
    about?: string;
    location?: string;
    rating?: number;
    logoUrl?: string;
    hours?: string;
    isVerified?: boolean;
    stats?: { followers: number; members: number; coaches: number };
    phone?: string;
    email?: string;
    website?: string;
    onPressLocation?: () => void;
    onPressCall?: () => void;
    onPressEmail?: () => void;
    onPressWebsite?: () => void;
    isOwner?: boolean;
    isFollowing?: boolean;
    followBusy?: boolean;
    onPressFollow?: () => void;
    onPressFollowers?: () => void;
    membershipStatus?: string | null;
    onPressJoin?: () => void;
}

export function GymInfoCard({
    name, about, location, rating = 0, logoUrl, hours, isVerified, stats,
    phone, email, website, onPressLocation, onPressCall, onPressEmail, onPressWebsite,
    isOwner, isFollowing, followBusy, onPressFollow, onPressFollowers, membershipStatus, onPressJoin,
}: GymInfoCardProps) {
    const card = useThemeColor({}, 'card');
    const background = useThemeColor({}, 'background');
    const border = useThemeColor({}, 'border');
    const primary = useThemeColor({}, 'primary');
    const secondary = useThemeColor({}, 'secondary');
    const badge = useThemeColor({}, 'badgeBg');
    const pending = GYM_SUBSCRIPTIONS_ENABLED && membershipStatus === 'pending';
    const member = GYM_SUBSCRIPTIONS_ENABLED && membershipStatus === 'active';
    const statusAction = !isOwner && (member || pending) ? onPressJoin : undefined;
    const hasContactActions = Boolean((location && onPressLocation) || (phone && onPressCall)
        || (email && onPressEmail) || (website && onPressWebsite));

    const contact = (label: string, icon: IconSymbolName, onPress: () => void) => (
        <Pressable accessibilityRole="button" onPress={onPress} style={[styles.action, styles.contactAction, { backgroundColor: badge }]}>
            <IconSymbol name={icon} size={14} color={primary} />
            <ThemedText style={styles.actionLabel}>{label}</ThemedText>
        </Pressable>
    );

    return (
        <View style={[styles.card, { backgroundColor: card }]}>
            <View style={styles.identity}>
                <Avatar source={logoUrl || undefined} name={name} size={58} />
                <View style={styles.identityDetails}>
                    <View style={styles.nameRow}>
                        <ThemedText accessibilityRole="header" style={styles.name} numberOfLines={2}>{name}</ThemedText>
                        {!!isVerified && <IconSymbol name="checkmark.seal.fill" size={17} color="#3897F0" />}
                    </View>
                    <View style={styles.detailsRow}>
                        {rating > 0 && (
                            <View style={styles.inline}>
                                <IconSymbol name="star.fill" size={13} color="#D99000" />
                                <ThemedText style={styles.detail}>{rating.toFixed(1)}</ThemedText>
                            </View>
                        )}
                        {!!hours && <ThemedText style={[styles.detail, { color: secondary }]}>{hours}</ThemedText>}
                    </View>
                </View>
            </View>

            {hasContactActions && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contactRow}>
                    {!!location && onPressLocation && contact('Directions', 'map.fill', onPressLocation)}
                    {!!phone && onPressCall && contact('Call', 'phone.fill', onPressCall)}
                    {!!email && onPressEmail && contact('Email', 'envelope.fill', onPressEmail)}
                    {!!website && onPressWebsite && contact('Website', 'link', onPressWebsite)}
                </ScrollView>
            )}

            {!isOwner && (
                <View style={styles.actionRow}>
                    {!!onPressFollow && (
                        <Pressable accessibilityRole="button" accessibilityState={{ selected: !!isFollowing }}
                            disabled={followBusy} onPress={onPressFollow}
                            style={[styles.action, { flex: 1, backgroundColor: isFollowing ? badge : primary, opacity: followBusy ? 0.65 : 1 }]}>
                            {isFollowing && <IconSymbol name="checkmark" size={15} color={primary} />}
                            <ThemedText style={[styles.actionLabel, !isFollowing && { color: background }]}>{isFollowing ? 'Following' : 'Follow gym'}</ThemedText>
                        </Pressable>
                    )}
                    {pending || member ? (
                        <View style={[styles.status, { backgroundColor: badge }]}>
                            <IconSymbol name={pending ? 'timer' : 'checkmark.seal.fill'} size={15} color={secondary} />
                            <ThemedText style={[styles.detail, { color: secondary }]}>{pending ? 'Subscription pending' : 'Subscribed'}</ThemedText>
                        </View>
                    ) : GYM_SUBSCRIPTIONS_ENABLED && !!onPressJoin && (
                        <Pressable accessibilityRole="button" onPress={onPressJoin}
                            style={[styles.action, { backgroundColor: primary }]}>
                            <ThemedText style={[styles.actionLabel, { color: background }]}>
                                {membershipStatus === 'rejected' ? 'Request to subscribe again' : 'Subscribe'}
                            </ThemedText>
                        </Pressable>
                    )}
                    {statusAction && (
                        <Pressable accessibilityRole="button" onPress={statusAction} style={styles.action}>
                            <ThemedText style={[styles.detail, { color: secondary }]}>
                                {pending ? 'Cancel request' : 'Unsubscribe'}
                            </ThemedText>
                        </Pressable>
                    )}
                </View>
            )}

            {!!about?.trim() && (
                <ThemedText style={[styles.about, { color: secondary }]}>{about.trim()}</ThemedText>
            )}

            {!!location && (
                <Pressable accessibilityRole={onPressLocation ? 'button' : undefined}
                    disabled={!onPressLocation} onPress={onPressLocation} style={styles.location}>
                    <IconSymbol name="location.fill" size={13} color={secondary} />
                    <ThemedText style={[styles.detail, styles.address, { color: secondary }]} numberOfLines={1} ellipsizeMode="tail">{location}</ThemedText>
                </Pressable>
            )}

            {stats && (
                <View style={[styles.stats, { borderColor: border }]}>
                    {([
                        ['Followers', stats.followers, onPressFollowers],
                        ...(GYM_SUBSCRIPTIONS_ENABLED ? [['Subscribers', stats.members, undefined] as const] : []),
                        ['Coaches', stats.coaches, undefined],
                    ] as const).map(([label, value, onPress]) => (
                        onPress ? (
                            <Pressable
                                key={label}
                                accessibilityRole="button"
                                accessibilityLabel={`View ${label.toLowerCase()}`}
                                onPress={onPress}
                                style={styles.stat}
                            >
                                <ThemedText style={styles.statNumber}>{(value || 0).toLocaleString()}</ThemedText>
                                <ThemedText style={[styles.detail, { color: secondary }]}>{label}</ThemedText>
                            </Pressable>
                        ) : (
                            <View key={label} style={styles.stat}>
                                <ThemedText style={styles.statNumber}>{(value || 0).toLocaleString()}</ThemedText>
                                <ThemedText style={[styles.detail, { color: secondary }]}>{label}</ThemedText>
                            </View>
                        )
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        width: '100%', maxWidth: 520, alignSelf: 'center',
        padding: 16, marginTop: -24, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: 14,
    },
    identity: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    identityDetails: { flex: 1, minWidth: 0, gap: 4 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    name: { flexShrink: 1, fontSize: 22, lineHeight: 27, fontWeight: '800' },
    detailsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    detail: { fontSize: 12, lineHeight: 17 },
    about: { fontSize: 14, lineHeight: 20 },
    location: { flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
    address: { flex: 1 },
    stats: { flexDirection: 'row', paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
    stat: { flex: 1, alignItems: 'center', gap: 2 },
    statNumber: { fontSize: 18, lineHeight: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
    actionRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    contactRow: { alignItems: 'center', gap: 8 },
    contactAction: { paddingHorizontal: 8, gap: 4 },
    action: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    actionLabel: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
    status: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10 },
});
