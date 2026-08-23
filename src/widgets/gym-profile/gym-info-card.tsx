import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface GymInfoCardProps {
    name: string;
    location?: string;
    rating?: number;
    logoUrl?: string;
    hours?: string;
    isVerified?: boolean;
    phone?: string;
    email?: string;
    website?: string;
    onPressLocation?: () => void;
    onPressCall?: () => void;
    onPressEmail?: () => void;
    onPressWebsite?: () => void;
}

function getGymInitials(name: string): string {
    if (!name) return 'GM';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function GymInfoCard({
    name,
    location,
    rating = 0,
    logoUrl,
    hours,
    isVerified,
    phone,
    email,
    website,
    onPressLocation,
    onPressCall,
    onPressEmail,
    onPressWebsite,
}: GymInfoCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    const hasCustomLogo = !!logoUrl && logoUrl.trim().length > 0;
    const hasActions = Boolean(phone || email || location || website);

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.topRow}>
                {hasCustomLogo ? (
                    <Image
                        source={{ uri: logoUrl }}
                        style={styles.logo}
                        contentFit="contain"
                        transition={200}
                    />
                ) : (
                    <LinearGradient
                        colors={['#faf0f0ff', '#f2eeeeff']}
                        style={[styles.logoPlaceholder, { borderColor: border }]}
                    >
                        <ThemedText style={[styles.initialsText, { color: primaryColor }]}>
                            {getGymInitials(name)}
                        </ThemedText>
                    </LinearGradient>
                )}

                <View style={styles.content}>
                    <View style={styles.headerRow}>
                        <View style={styles.nameContainer}>
                            <ThemedText style={styles.name} type="subtitle" numberOfLines={1}>{name}</ThemedText>
                            {Boolean(isVerified) && (
                                <View style={[styles.verifiedBadge, { backgroundColor: '#3897f0' }]}>
                                    <IconSymbol name="checkmark.seal.fill" size={12} color="#FFFFFF" />
                                </View>
                            )}
                        </View>
                        <View style={styles.ratingPill}>
                            <IconSymbol name="star.fill" size={16} color="#FFB800" />
                            <ThemedText style={styles.ratingText}>{rating && rating > 0 ? rating.toFixed(1) : 'New'}</ThemedText>
                        </View>
                    </View>

                    <View style={styles.locationRow}>
                        <TouchableOpacity
                            onPress={onPressLocation}
                            disabled={!onPressLocation}
                            activeOpacity={0.7}
                            style={styles.locationContainer}
                        >
                            <View style={[styles.iconWrapper, { backgroundColor: secondaryText + '15' }]}>
                                <IconSymbol name="location.fill" size={12} color={secondaryText} />
                            </View>
                            <ThemedText style={styles.locationText} numberOfLines={1}>
                                {location || 'Address not provided'}
                            </ThemedText>
                        </TouchableOpacity>
                    </View>

                    {!!hours && (
                        <View style={styles.hoursRow}>
                            <View style={[styles.iconWrapper, { backgroundColor: primaryColor + '15' }]}>
                                <IconSymbol name="clock.fill" size={12} color={primaryColor} />
                            </View>
                            <ThemedText style={[styles.hoursText, { color: secondaryText }]} numberOfLines={1}>
                                {hours}
                            </ThemedText>
                        </View>
                    )}
                </View>
            </View>

            {hasActions && (
                <View style={[styles.utilityActionRow, { borderTopColor: border }]}>
                    {!!phone && (
                        <TouchableOpacity
                            onPress={onPressCall}
                            activeOpacity={0.7}
                            style={[styles.utilityBtn, { borderColor: border }]}
                        >
                            <IconSymbol name="phone.fill" size={13} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Call</ThemedText>
                        </TouchableOpacity>
                    )}

                    {!!email && (
                        <TouchableOpacity
                            onPress={onPressEmail}
                            activeOpacity={0.7}
                            style={[styles.utilityBtn, { borderColor: border }]}
                        >
                            <IconSymbol name="envelope.fill" size={13} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Email</ThemedText>
                        </TouchableOpacity>
                    )}

                    {!!location && (
                        <TouchableOpacity
                            onPress={onPressLocation}
                            activeOpacity={0.7}
                            style={[styles.utilityBtn, { borderColor: border }]}
                        >
                            <IconSymbol name="map.fill" size={13} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Directions</ThemedText>
                        </TouchableOpacity>
                    )}

                    {!!website && (
                        <TouchableOpacity
                            onPress={onPressWebsite}
                            activeOpacity={0.7}
                            style={[styles.utilityBtn, { borderColor: border }]}
                        >
                            <IconSymbol name="link" size={13} color={primaryColor} />
                            <ThemedText style={styles.utilityBtnText}>Website</ThemedText>
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 16,
        marginTop: -50,
        padding: 14,
        borderRadius: 20,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 6,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logo: {
        width: 64,
        height: 64,
        borderRadius: 16,
        backgroundColor: '#1E1E1E',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    logoPlaceholder: {
        width: 64,
        height: 64,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    initialsText: {
        fontSize: 22,
        fontWeight: '900',
        letterSpacing: 1,
    },
    content: {
        flex: 1,
        marginLeft: 14,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    nameContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginRight: 8,
    },
    name: {
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: -0.3,
    },
    verifiedBadge: {
        width: 16,
        height: 16,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ratingPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(255,184,0,0.12)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },
    ratingText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#FFB800',
    },
    locationRow: {
        marginTop: 6,
    },
    locationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    iconWrapper: {
        width: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    locationText: {
        fontSize: 13,
        opacity: 0.75,
        flex: 1,
    },
    hoursRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 4,
    },
    hoursText: {
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
    },
    utilityActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    utilityBtn: {
        flex: 1,
        height: 36,
        borderRadius: 10,
        borderWidth: 1,
        backgroundColor: 'rgba(255,255,255,0.03)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    utilityBtnText: {
        fontSize: 12,
        fontWeight: '600',
    },
});
