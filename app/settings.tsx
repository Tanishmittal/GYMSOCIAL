import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Switch,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SettingsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [isPrivate, setIsPrivate] = useState(false);
    const [likesEnabled, setLikesEnabled] = useState(true);
    const [followsEnabled, setFollowsEnabled] = useState(true);
    const [bookingsEnabled, setBookingsEnabled] = useState(true);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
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
                    <Ionicons name={icon} size={22} color={primaryColor} />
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
                <Ionicons name="chevron-forward" size={20} color={secondaryText} />
            )}
        </TouchableOpacity>
    );

    const SectionHeader = ({ title }: { title: string }) => (
        <ThemedText style={[styles.sectionHeader, { color: secondaryText }]}>{title}</ThemedText>
    );

    return (
        <ThemedView style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={24} color={textColor} />
                </TouchableOpacity>
                <ThemedText style={styles.headerTitle}>Settings</ThemedText>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <SectionHeader title="ACCOUNT" />
                <SettingRow icon="person-outline" label="Personal Information" type="link" onPress={() => router.push('/edit-profile')} />
                <SettingRow icon="lock-closed-outline" label="Privacy" type="switch" value={isPrivate} onValueChange={setIsPrivate} />
                <SettingRow icon="shield-checkmark-outline" label="Security" type="link" />

                <SectionHeader title="NOTIFICATIONS" />
                <SettingRow icon="heart-outline" label="Likes and Comments" type="switch" value={likesEnabled} onValueChange={setLikesEnabled} />
                <SettingRow icon="people-outline" label="New Followers" type="switch" value={followsEnabled} onValueChange={setFollowsEnabled} />
                <SettingRow icon="calendar-outline" label="Gym Bookings" type="switch" value={bookingsEnabled} onValueChange={setBookingsEnabled} />

                <SectionHeader title="PREFERENCES" />
                <SettingRow icon="moon-outline" label="Dark mode" type="link" />
                <SettingRow icon="language-outline" label="Language" type="link" />
                <SettingRow icon="speedometer-outline" label="Units (Metric/Imperial)" type="link" />

                <SectionHeader title="SUPPORT" />
                <SettingRow icon="help-circle-outline" label="Help Center" type="link" />
                <SettingRow icon="information-circle-outline" label="About GymSocial" type="link" />

                <TouchableOpacity style={styles.logoutButton}>
                    <ThemedText style={styles.logoutText}>Log Out</ThemedText>
                </TouchableOpacity>

                <View style={styles.footer}>
                    <ThemedText style={[styles.version, { color: secondaryText }]}>Version 1.0.4</ThemedText>
                </View>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
    },
    backButton: {
        width: 40,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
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
