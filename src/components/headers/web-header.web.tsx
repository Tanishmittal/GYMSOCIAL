import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@/components/navigation/navigation-context';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';

export function WebHeader() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const backgroundColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const iconColor = useThemeColor({}, 'icon');
    const tintColor = useThemeColor({}, 'tint');
    const { setChatOpen } = useNavigation();
    const placeholderColor = '#8E8E93';

    if (Platform.OS !== 'web') return null;

    return (
        <View style={[styles.container, { backgroundColor, borderBottomColor: borderColor }]}>
            <View style={styles.leftSection}>
                <ThemedText style={styles.brandText}>GYMSOCIAL</ThemedText>
            </View>

            <View style={styles.centerSection}>
                <View style={[styles.searchContainer, { backgroundColor: '#F2F4F7' }]}>
                    <IconSymbol name="search" size={20} color={placeholderColor} />
                    <TextInput
                        placeholder="Search trainers, gyms, or workouts..."
                        placeholderTextColor={placeholderColor}
                        style={styles.searchInput}
                    />
                </View>
            </View>

            <View style={styles.rightSection}>
                <TouchableOpacity style={styles.iconButton} onPress={() => setChatOpen(true)}>
                    <IconSymbol name="paperplane.fill" size={20} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/notifications')}>
                    <IconSymbol name="bell.fill" size={26} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.userBadge} onPress={() => router.push('/profile')}>
                    <View style={[styles.avatarPlaceholder, { backgroundColor: tintColor }]} />
                    {width > 1200 && <ThemedText style={styles.userName}>Marcus Rivera</ThemedText>}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 0,
        borderBottomWidth: 1,
        backgroundColor: '#fff',
    },
    leftSection: {
        width: 150,
    },
    brandText: {
        fontSize: 22,
        fontWeight: '900',
        letterSpacing: 1,
    },
    centerSection: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        maxWidth: 500,
        height: 40,
        paddingHorizontal: 12,
        borderRadius: 10,
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        outlineStyle: 'none',
    } as any,
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    iconButton: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },
    userBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 16,
        paddingLeft: 16,
        borderLeftWidth: 1,
        borderLeftColor: '#E5E5EA',
    },
    avatarPlaceholder: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    userName: {
        marginLeft: 10,
        fontSize: 14,
        fontWeight: '600',
    },
});
