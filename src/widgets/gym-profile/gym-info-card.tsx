import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';


interface GymInfoCardProps {
    name: string;
    about?: string;
    location?: string;
    rating?: number;
    logoUrl?: string;
    hours?: string;
    isVerified?: boolean;
    stats?: {
        followers: number;
        members: number;
        coaches: number;
    };
    phone?: string;
    email?: string;
    website?: string;
    onPressLocation?: () => void;
    onPressCall?: () => void;
    onPressEmail?: () => void;
    onPressWebsite?: () => void;
    // Primary Actions
    isOwner?: boolean;
    isFollowing?: boolean;
    onPressFollow?: () => void;
    membershipStatus?: string | null;
    onPressJoin?: () => void;
    onPressEdit?: () => void;
}

function getGymInitials(name: string): string {
    if (!name) return 'GM';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatCount(num: number): string {
    if (!num || isNaN(num)) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(num);
}

export function GymInfoCard({
    name,
    about,
    location,
    rating = 0,
    logoUrl,
    hours,
    isVerified,
    stats,
    phone,
    email,
    website,
    onPressLocation,
    onPressCall,
    onPressEmail,
    onPressWebsite,
    isOwner,
    isFollowing,
    onPressFollow,
    membershipStatus,
    onPressJoin,
    onPressEdit,
}: GymInfoCardProps) {
    const isDark = useColorScheme() === 'dark';
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const hasCustomLogo = !!logoUrl && logoUrl.trim().length > 0;
    const hasActions = Boolean(phone || email || location || website);
    const cleanAbout = about?.trim();

    return (
        <View
            style={[
                styles.container,
                {
                    backgroundColor: isDark ? '#141417' : cardBg,
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : border,
                },
            ]}
        >
            {/* 1. TOP ROW: LOGO + (NAME & STATS) */}
            <View style={styles.topRow}>
                {hasCustomLogo ? (
                    <Image
                        source={{ uri: logoUrl }}
                        style={[
                            styles.logo,
                            {
                                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
                            },
                        ]}
                        contentFit="cover"
                        transition={200}
                    />
                ) : (
                    <LinearGradient
                        colors={isDark ? ['#2C2C32', '#1C1C20'] : ['#F8F8FA', '#EDEDF2']}
                        style={[
                            styles.logoPlaceholder,
                            {
                                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
                            },
                        ]}
                    >
                        <ThemedText style={[styles.initialsText, { color: primaryColor }]}>
                            {getGymInitials(name)}
                        </ThemedText>
                    </LinearGradient>
                )}

                <View style={styles.content}>
                    {/* Name + Verified + Rating */}
                    <View style={styles.headerRow}>
                        <View style={styles.nameContainer}>
                            <ThemedText style={styles.name} type="subtitle" numberOfLines={1}>
                                {name}
                            </ThemedText>
                            {Boolean(isVerified) && (
                                <View style={[styles.verifiedBadge, { backgroundColor: '#3897f0' }]}>
                                    <IconSymbol name="checkmark.seal.fill" size={11} color="#FFFFFF" />
                                </View>
                            )}
                        </View>

                        <View style={styles.ratingPill}>
                            <IconSymbol name="star.fill" size={12} color="#FFB800" />
                            <ThemedText style={styles.ratingText}>
                                {rating && rating > 0 ? rating.toFixed(1) : 'New'}
                            </ThemedText>
                        </View>
                    </View>

                    {/* Stats Directly Under the Name */}
                    {!!stats && (
                        <View
                            style={[
                                styles.statsRowInline,

                            ]}
                        >
                            <View style={styles.statColInline}>
                                <ThemedText style={styles.statValue}>{formatCount(stats.followers)}</ThemedText>
                                <ThemedText style={[styles.statLabel, { color: secondaryText }]}>Followers</ThemedText>
                            </View>
                            <View
                                style={[
                                    styles.statDividerInline,
                                    { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                                ]}
                            />
                            <View style={styles.statColInline}>
                                <ThemedText style={styles.statValue}>{formatCount(stats.members)}</ThemedText>
                                <ThemedText style={[styles.statLabel, { color: secondaryText }]}>Members</ThemedText>
                            </View>
                            <View
                                style={[
                                    styles.statDividerInline,
                                    { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                                ]}
                            />
                            <View style={styles.statColInline}>
                                <ThemedText style={styles.statValue}>{formatCount(stats.coaches)}</ThemedText>
                                <ThemedText style={[styles.statLabel, { color: secondaryText }]}>Coaches</ThemedText>
                            </View>
                        </View>
                    )}
                </View>
            </View>

            {/* 2. LOCATION & TIMING (ABOVE ABOUT) */}
            <View style={styles.metaContainer}>
                {/* Location */}
                <TouchableOpacity
                    onPress={onPressLocation}
                    disabled={!onPressLocation}
                    activeOpacity={0.7}
                    style={styles.locationRow}
                >
                    <IconSymbol name="location.fill" size={13} color={primaryColor} />
                    <ThemedText style={[styles.locationText, { color: secondaryText }]} numberOfLines={1}>
                        {location || 'Address not provided'}
                    </ThemedText>
                </TouchableOpacity>

                {/* Timing */}
                {!!hours && (
                    <View style={styles.hoursRow}>
                        <View style={styles.statusDot} />
                        <ThemedText style={[styles.hoursText, { color: secondaryText }]} numberOfLines={1}>
                            {hours}
                        </ThemedText>
                    </View>
                )}
            </View>

            {/* 3. ABOUT (CLEAN, NO BACKGROUND) */}
            {cleanAbout && cleanAbout.length > 0 ? (
                <ThemedText style={[styles.aboutText, { color: secondaryText }]} numberOfLines={3}>
                    {cleanAbout}
                </ThemedText>
            ) : null}

            {/* 4. UTILITY ACTIONS (SCROLLABLE ROW) */}
            {hasActions && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.utilityActionRow}
                >
                    {!!phone && (
                        <TouchableOpacity
                            onPress={onPressCall}
                            activeOpacity={0.7}
                            style={[
                                styles.utilityBtn,
                                {
                                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : border,
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F6F6F9',
                                },
                            ]}
                        >
                            <IconSymbol name="phone.fill" size={12} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Call</ThemedText>
                        </TouchableOpacity>
                    )}

                    {!!email && (
                        <TouchableOpacity
                            onPress={onPressEmail}
                            activeOpacity={0.7}
                            style={[
                                styles.utilityBtn,
                                {
                                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : border,
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F6F6F9',
                                },
                            ]}
                        >
                            <IconSymbol name="envelope.fill" size={12} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Email</ThemedText>
                        </TouchableOpacity>
                    )}

                    {!!location && (
                        <TouchableOpacity
                            onPress={onPressLocation}
                            activeOpacity={0.7}
                            style={[
                                styles.utilityBtn,
                                {
                                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : border,
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F6F6F9',
                                },
                            ]}
                        >
                            <IconSymbol name="map.fill" size={12} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Directions</ThemedText>
                        </TouchableOpacity>
                    )}

                    {!!website && (
                        <TouchableOpacity
                            onPress={onPressWebsite}
                            activeOpacity={0.7}
                            style={[
                                styles.utilityBtn,
                                {
                                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : border,
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F6F6F9',
                                },
                            ]}
                        >
                            <IconSymbol name="link" size={12} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Website</ThemedText>
                        </TouchableOpacity>
                    )}
                </ScrollView>
            )}


            {/* 5. PRIMARY ACTION ROW (WIDTH ACCORDING TO CONTENT) */}
            {isOwner ? (
                <View style={styles.primaryActionRow}>
                    <TouchableOpacity
                        onPress={onPressEdit}
                        activeOpacity={0.8}
                        style={[
                            styles.manageBtn,
                            {
                                backgroundColor: isDark ? '#1C1C20' : '#F2F2F7',
                                borderColor: isDark ? 'rgba(255,255,255,0.1)' : border,
                            },
                        ]}
                    >
                        <IconSymbol name="pencil" size={14} color={primaryColor} />
                        <ThemedText style={[styles.manageBtnText, { color: primaryColor }]}>
                            Edit Gym Profile
                        </ThemedText>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.primaryActionRow}>
                    <TouchableOpacity
                        onPress={onPressFollow}
                        activeOpacity={0.8}
                        style={[
                            styles.followBtn,
                            {
                                backgroundColor: isFollowing
                                    ? (isDark ? '#1C1C20' : '#F2F2F7')
                                    : primaryColor,
                                borderColor: isFollowing ? border : primaryColor,
                            },
                        ]}
                    >
                        <IconSymbol
                            name={isFollowing ? 'checkmark' : 'plus'}
                            size={14}
                            color={isFollowing ? textColor : (isDark ? '#000000' : '#FFFFFF')}
                        />
                        <ThemedText
                            style={[
                                styles.followBtnText,
                                { color: isFollowing ? textColor : (isDark ? '#000000' : '#FFFFFF') },
                            ]}
                        >
                            {isFollowing ? 'Following' : 'Follow'}
                        </ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={onPressJoin}
                        disabled={membershipStatus === 'pending'}
                        activeOpacity={0.8}
                        style={[
                            styles.joinBtn,
                            {
                                backgroundColor:
                                    membershipStatus === 'active'
                                        ? (isDark ? '#1C1C20' : '#F2F2F7')
                                        : accentColor,
                                borderWidth: membershipStatus === 'active' ? 1 : 0,
                                borderColor: accentColor,
                                opacity: membershipStatus === 'pending' ? 0.7 : 1,
                            },
                        ]}
                    >
                        <IconSymbol
                            name={
                                membershipStatus === 'active'
                                    ? 'checkmark.seal.fill'
                                    : membershipStatus === 'pending'
                                        ? 'timer'
                                        : 'person.badge.plus'
                            }
                            size={14}
                            color={membershipStatus === 'active' ? accentColor : '#FFFFFF'}
                        />
                        <ThemedText
                            style={[
                                styles.joinBtnText,
                                {
                                    color: membershipStatus === 'active' ? accentColor : '#FFFFFF',
                                },
                            ]}
                        >
                            {membershipStatus === 'active'
                                ? 'Active Member'
                                : membershipStatus === 'pending'
                                    ? 'Request Pending'
                                    : membershipStatus === 'rejected'
                                        ? 'Reapply to Join'
                                        : 'Request to Join'}
                        </ThemedText>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        padding: 16,
        marginTop: -45,
        borderBottomWidth: 1.5,

        gap: 12,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logo: {
        width: 76,
        height: 76,
        borderRadius: 20,
        backgroundColor: '#1E1E1E',
        borderWidth: 2,
    },
    logoPlaceholder: {
        width: 76,
        height: 76,
        borderRadius: 20,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    initialsText: {
        fontSize: 24,
        fontWeight: '900',
        letterSpacing: 1,
    },
    content: {
        flex: 1,
        marginLeft: 12,
        gap: 8,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    name: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: -0.3,
    },
    verifiedBadge: {
        width: 17,
        height: 17,
        borderRadius: 8.5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ratingPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        borderRadius: 10,
    },
    ratingText: {
        fontSize: 12,
        fontWeight: '800',
        color: '#FFB800',
    },
    statsRowInline: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        borderRadius: 14,
    },
    statColInline: {
        alignItems: 'center',
        gap: 1,
    },
    statValue: {
        fontSize: 15,
        fontWeight: '900',
        letterSpacing: -0.2,
    },
    statLabel: {
        fontSize: 9.5,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    statDividerInline: {
        width: 1,
        height: 20,
    },
    metaContainer: {
        gap: 4,
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    locationText: {
        fontSize: 12.5,
        flex: 1,
        fontWeight: '500',
    },
    hoursRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statusDot: {
        width: 6.5,
        height: 6.5,
        borderRadius: 3.5,
        backgroundColor: '#30D158',
    },
    hoursText: {
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
    },
    aboutText: {
        fontSize: 13,
        lineHeight: 19,
    },
    utilityActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 2,
    },

    utilityBtn: {
        height: 36,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        alignSelf: 'flex-start',
    },
    utilityBtnText: {
        fontSize: 12,
        fontWeight: '700',
    },
    primaryActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flexWrap: 'wrap',
        marginTop: 2,
    },
    followBtn: {
        height: 42,
        paddingHorizontal: 20,
        borderRadius: 21,
        borderWidth: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        alignSelf: 'flex-start',
    },
    followBtnText: {
        fontSize: 13.5,
        fontWeight: '800',
    },
    joinBtn: {
        height: 42,
        paddingHorizontal: 22,
        borderRadius: 21,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        alignSelf: 'flex-start',
    },
    joinBtnText: {
        fontSize: 13.5,
        fontWeight: '800',
    },
    manageBtn: {
        height: 42,
        paddingHorizontal: 20,
        borderRadius: 21,
        borderWidth: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        alignSelf: 'flex-start',
    },
    manageBtnText: {
        fontSize: 13.5,
        fontWeight: '800',
    },
});
