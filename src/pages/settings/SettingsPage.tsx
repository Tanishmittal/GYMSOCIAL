import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useAuth } from '@/services/auth-context';
import { ScreenHeader } from '@/widgets/headers';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ScrollView,
    StyleSheet,
    Switch,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSettingsPage } from './useSettingsPage';

export function SettingsPage() {
    const router = useRouter();
    const { signOut } = useAuth();
    const {
        isPrivate,
        setIsPrivate,
        likesEnabled,
        setLikesEnabled,
        followsEnabled,
        setFollowsEnabled,
        bookingsEnabled,
        setBookingsEnabled,
    } = useSettingsPage();

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const SettingRow = ({ icon, label, value, onValueChange, type = 'switch', onPress }: any) => (
        <TouchableOpacity
            style={[styles.row, { borderBottomColor: borderColor }]}
            onPress={onPress}
            disabled={type === 'switch'}
        >
            <View style={styles.rowLeft}>
                <View style={[styles.iconContainer, { backgroundColor: cardColor }]}>
                    <IconSymbol name={icon} size={22} color={primaryColor} />
                </View>
                <ThemedText style={styles.label}>{label}</ThemedText>
            </View>
            {type === 'switch' ? (
                <Switch
                    value={value}
                    onValueChange={onValueChange}
                    trackColor={{ false: '#767577', true: primaryColor + '80' }}
                    thumbColor={value ? primaryColor : '#f4f3f4'}
                />
            ) : (
                <IconSymbol name="chevron.right" size={20} color={secondaryText} />
            )}
        </TouchableOpacity>
    );

    const SectionHeader = ({ title }: { title: string }) => (
        <ThemedText style={[styles.sectionHeader, { color: secondaryText }]}>{title}</ThemedText>
    );

    return (
        <AppShell hideHeaderOnMobile={true}>
            <ThemedView style={styles.container}>
                <ScreenHeader title="Settings" leftAction="back" />

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <SectionHeader title="ACCOUNT" />
                    <SettingRow
                        icon="person.fill"
                        label="Personal Information"
                        type="link"
                        onPress={() => router.push('/edit-profile')}
                    />
                    <SettingRow
                        icon="lock.fill"
                        label="Privacy"
                        type="switch"
                        value={isPrivate}
                        onValueChange={setIsPrivate}
                    />
                    <SettingRow
                        icon="shield.fill"
                        label="Security"
                        type="link"
                    />

                    <SectionHeader title="NOTIFICATIONS" />
                    <SettingRow
                        icon="heart.fill"
                        label="Likes and Comments"
                        type="switch"
                        value={likesEnabled}
                        onValueChange={setLikesEnabled}
                    />
                    <SettingRow
                        icon="person.2.fill"
                        label="New Followers"
                        type="switch"
                        value={followsEnabled}
                        onValueChange={setFollowsEnabled}
                    />
                    <SettingRow
                        icon="calendar"
                        label="Gym Bookings"
                        type="switch"
                        value={bookingsEnabled}
                        onValueChange={setBookingsEnabled}
                    />

                    <SectionHeader title="PREFERENCES" />
                    <SettingRow icon="moon.fill" label="Dark mode" type="link" />
                    <SettingRow icon="globe" label="Language" type="link" />
                    <SettingRow icon="ruler.fill" label="Units (Metric/Imperial)" type="link" />

                    <SectionHeader title="SUPPORT" />
                    <SettingRow icon="questionmark.circle.fill" label="Help Center" type="link" />
                    <SettingRow icon="info.circle.fill" label="About GymSocial" type="link" />

                    <TouchableOpacity style={styles.logoutButton} onPress={signOut}>
                        <ThemedText style={styles.logoutText}>Log Out</ThemedText>
                    </TouchableOpacity>

                    <View style={styles.footer}>
                        <ThemedText style={[styles.version, { color: secondaryText }]}>Version 1.0.4</ThemedText>
                    </View>
                </ScrollView>
            </ThemedView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: '700',
        paddingHorizontal: 20,
        marginTop: 24,
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    label: {
        fontSize: 16,
        fontWeight: '500',
    },
    logoutButton: {
        marginTop: 40,
        paddingVertical: 16,
        alignItems: 'center',
    },
    logoutText: {
        color: '#F04438',
        fontWeight: 'bold',
        fontSize: 16,
    },
    footer: {
        alignItems: 'center',
        marginTop: 20,
    },
    version: {
        fontSize: 12,
    }
});
