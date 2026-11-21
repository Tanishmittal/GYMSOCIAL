import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    Pressable,
    StyleProp,
    StyleSheet,
    TextStyle,
    TouchableOpacity,
    View,
    ViewStyle,
} from 'react-native';

import { Avatar, AvatarSize } from './avatar';
import { IconSymbol } from './icon-symbol';
import { ThemedText } from './themed-text';

export interface UserIdentityData {
    id?: string;
    name?: string;
    username?: string;
    avatar?: string;
    isVerified?: boolean;
    isTrainer?: boolean;
    isGym?: boolean;
    isOnline?: boolean;
}

export interface UserIdentityProps {
    user: UserIdentityData;
    subtitle?: React.ReactNode;
    layout?: 'row' | 'card';
    size?: AvatarSize;
    showBorder?: boolean;
    borderColor?: string;
    rightAction?: React.ReactNode;
    bottomAction?: React.ReactNode;
    onPress?: () => void;
    disablePress?: boolean;
    style?: StyleProp<ViewStyle>;
    contentStyle?: StyleProp<ViewStyle>;
    nameStyle?: StyleProp<TextStyle>;
    subtitleStyle?: StyleProp<TextStyle>;
}

export function UserIdentity({
    user,
    subtitle,
    layout = 'row',
    size = 'md',
    showBorder = false,
    borderColor,
    rightAction,
    bottomAction,
    onPress,
    disablePress = false,
    style,
    contentStyle,
    nameStyle,
    subtitleStyle,
}: UserIdentityProps) {
    const router = useRouter();
    const { user: authUser } = useAuth();
    const secondaryColor = useThemeColor({}, 'secondary');
    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const defaultBorderColor = useThemeColor({}, 'border');

    const displayName = user.name || user.username || 'Member';
    const isCard = layout === 'card';

    const handleDefaultPress = () => {
        if (disablePress) return;
        if (onPress) {
            onPress();
            return;
        }

        if (!user.id) return;

        // If clicking on self anywhere in the app, navigate directly to own Profile tab
        if (authUser?.id && user.id === authUser.id) {
            router.push('/(tabs)/profile');
            return;
        }

        if (user.isGym) {
            router.push({ pathname: '/gym/[id]', params: { id: user.id } });
        } else if (user.isTrainer) {
            router.push({ pathname: '/trainer/[id]' as any, params: { id: user.id } });
        } else {
            router.push({ pathname: '/user/[id]', params: { id: user.id } });
        }
    };

    const isPressable = !disablePress && (!!onPress || !!user.id);
    const Container = isPressable ? TouchableOpacity : View;
    const containerProps = isPressable
        ? { onPress: handleDefaultPress, activeOpacity: 0.75 }
        : {};

    const avatarElement = (
        <Avatar
            uri={user.avatar}
            name={displayName}
            size={isCard && size === 'md' ? 'xl' : size}
            showBorder={showBorder}
            borderColor={borderColor}
            isVerified={user.isVerified}
            isOnline={user.isOnline}
        />
    );

    const nameElement = (
        <View style={styles.nameRow}>
            <ThemedText
                numberOfLines={1}
                style={[
                    styles.name,
                    isCard && styles.cardName,
                    nameStyle,
                ]}
            >
                {displayName}
            </ThemedText>

            {user.isTrainer && (
                <View style={[styles.trainerTag, { backgroundColor: primaryColor + '18' }]}>
                    <ThemedText style={[styles.trainerTagText, { color: primaryColor }]}>
                        TRAINER
                    </ThemedText>
                </View>
            )}
        </View>
    );

    const subtitleElement = subtitle ? (
        typeof subtitle === 'string' ? (
            <ThemedText
                numberOfLines={1}
                style={[
                    styles.subtitle,
                    { color: secondaryColor },
                    isCard && styles.cardSubtitle,
                    subtitleStyle,
                ]}
            >
                {subtitle}
            </ThemedText>
        ) : (
            subtitle
        )
    ) : null;

    if (isCard) {
        return (
            <Container
                {...containerProps}
                style={[
                    styles.cardContainer,
                    { backgroundColor: cardBg, borderColor: defaultBorderColor },
                    style,
                ]}
            >
                <View style={styles.cardAvatarWrapper}>{avatarElement}</View>

                <View style={[styles.cardContent, contentStyle]}>
                    {nameElement}
                    {subtitleElement}
                </View>

                {bottomAction && <View style={styles.cardBottomAction}>{bottomAction}</View>}
                {rightAction && <View style={styles.cardTopRightAction}>{rightAction}</View>}
            </Container>
        );
    }

    return (
        <View style={[styles.rowWrapper, style]}>
            <Container
                {...containerProps}
                style={[styles.rowMain, contentStyle]}
            >
                {avatarElement}
                <View style={styles.textContent}>
                    {nameElement}
                    {subtitleElement}
                </View>
            </Container>

            {rightAction && <View style={styles.rightActionContainer}>{rightAction}</View>}
        </View>
    );
}

// Sub-components for flexible custom layouts
UserIdentity.Avatar = Avatar;

UserIdentity.Name = function UserIdentityName({
    name,
    isVerified,
    isTrainer,
    style,
}: {
    name: string;
    isVerified?: boolean;
    isTrainer?: boolean;
    style?: StyleProp<TextStyle>;
}) {
    const primaryColor = useThemeColor({}, 'primary');
    return (
        <View style={styles.nameRow}>
            <ThemedText numberOfLines={1} style={[styles.name, style]}>
                {name}
            </ThemedText>
            {isVerified && (
                <IconSymbol name="checkmark.seal.fill" size={14} color={primaryColor} />
            )}
            {isTrainer && (
                <View style={[styles.trainerTag, { backgroundColor: primaryColor + '18' }]}>
                    <ThemedText style={[styles.trainerTagText, { color: primaryColor }]}>
                        TRAINER
                    </ThemedText>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    rowWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    rowMain: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    textContent: {
        flex: 1,
        justifyContent: 'center',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    name: {
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: -0.2,
    },
    subtitle: {
        fontSize: 12,
        marginTop: 2,
    },
    trainerTag: {
        paddingHorizontal: 6,
        paddingVertical: 1.5,
        borderRadius: 6,
    },
    trainerTagText: {
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    rightActionContainer: {
        marginLeft: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Card Layout
    cardContainer: {
        width: 150,
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'relative',
    },
    cardAvatarWrapper: {
        marginBottom: 10,
    },
    cardContent: {
        alignItems: 'center',
        width: '100%',
    },
    cardName: {
        textAlign: 'center',
        fontSize: 14,
        fontWeight: '700',
    },
    cardSubtitle: {
        textAlign: 'center',
        fontSize: 11,
        marginTop: 3,
    },
    cardBottomAction: {
        width: '100%',
        marginTop: 12,
    },
    cardTopRightAction: {
        position: 'absolute',
        top: 8,
        right: 8,
    },
});
