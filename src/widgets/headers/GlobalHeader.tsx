import { GymSocialLogo } from '@/elements/gym-social-logo';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useUnreadMessages } from '@/hooks/use-unread-messages';
import { useUnreadNotifications } from '@/hooks/use-unread-notifications';
import { useNavigation } from '@/ui-state/navigation-context';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function GlobalHeader() {
    const insets = useSafeAreaInsets();
    const { width, fontScale } = useWindowDimensions();
    const showBrandName = width >= (Platform.OS === 'web' ? 272 : 228) + 120 * fontScale;
    const iconColor = useThemeColor({}, 'text');
    const cardBg = useThemeColor({}, 'card');
    const { toggleSidebar, toggleHub } = useNavigation();
    const { unreadCount } = useUnreadNotifications();
    const { unreadCount: unreadMessagesCount } = useUnreadMessages();
    const router = useRouter();

    return (
        <View style={[styles.container, { paddingTop: insets.top + 6 }]}>
            <View style={styles.leftSection}>
                {Platform.OS === 'web' && (
                    <TouchableOpacity
                        style={[styles.headerCircle, { backgroundColor: cardBg }]}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        onPress={() => {
                            toggleSidebar();
                        }}
                        accessibilityLabel="Toggle menu"
                        accessibilityRole="button"
                    >
                        <IconSymbol name="menu" size={20} color={iconColor} />
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={[styles.headerCircle, { backgroundColor: cardBg }]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                        toggleHub();
                    }}
                    accessibilityLabel="Hub"
                    accessibilityRole="button"
                >
                    <IconSymbol name="square.grid.2x2.fill" size={19} color={iconColor} />
                </TouchableOpacity>

                <GymSocialLogo size={32} />
                {showBrandName && (
                    <ThemedText style={styles.brandText} numberOfLines={1}>GYMSOCIAL</ThemedText>
                )}
            </View>

            <View style={styles.rightSection}>
                <TouchableOpacity
                    style={[styles.headerCircle, { backgroundColor: cardBg }]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                        router.push('/create-post');
                    }}
                    accessibilityLabel="Create Post"
                    accessibilityRole="button"
                >
                    <IconSymbol name="plus.app" size={20} color={iconColor} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.headerCircle, { backgroundColor: cardBg }]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                        router.push('/messages');
                    }}
                    accessibilityLabel="Messages"
                    accessibilityRole="button"
                >
                    <View style={styles.iconWrapper}>
                        <IconSymbol name="paperplane.fill" size={19} color={iconColor} />
                        {unreadMessagesCount > 0 && (
                            <View style={[styles.unreadBadge, { borderColor: cardBg }]}>
                                <ThemedText style={styles.unreadBadgeText}>
                                    {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                                </ThemedText>
                            </View>
                        )}
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.headerCircle, { backgroundColor: cardBg }]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                        router.push('/notifications');
                    }}
                    accessibilityLabel="Notifications"
                    accessibilityRole="button"
                >
                    <View style={styles.iconWrapper}>
                        <IconSymbol name="bell.fill" size={20} color={iconColor} />
                        {unreadCount > 0 && (
                            <View style={[styles.unreadBadge, { borderColor: cardBg }]}>
                                <ThemedText style={styles.unreadBadgeText}>
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </ThemedText>
                            </View>
                        )}
                    </View>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingBottom: 6,
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 8,
    },
    brandText: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 4,
    },
    headerCircle: {
        width: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 0,
    },
    iconWrapper: {
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    unreadBadge: {
        position: 'absolute',
        top: -4,
        right: -6,
        backgroundColor: '#FF3B30',
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        paddingHorizontal: 3,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
    },
    unreadBadgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '800',
        lineHeight: 11,
        textAlign: 'center',
    },
});
