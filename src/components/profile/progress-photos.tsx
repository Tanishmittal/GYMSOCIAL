import React from 'react';
import { StyleSheet, View, ScrollView, Image, Pressable } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

const PROGRESS_DATA = [
    {
        id: '1',
        date: 'Jan 2024',
        label: 'Start',
        image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400',
    },
    {
        id: '2',
        date: 'Apr 2024',
        label: '3 Months',
        image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400',
    },
    {
        id: '3',
        date: 'Jul 2024',
        label: '6 Months',
        image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400',
    },
    {
        id: '4',
        date: 'Oct 2024',
        label: '9 Months',
        image: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=400',
    },
];

export function ProgressPhotos() {
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.header}>
                <ThemedText style={[styles.title, { color: textColor }]}>PROGRESS PHOTOS</ThemedText>
                <Pressable>
                    <ThemedText style={[styles.addButton, { color: accentColor }]}>+ Add</ThemedText>
                </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {PROGRESS_DATA.map((item) => (
                    <View key={item.id} style={styles.photoCard}>
                        <Image source={{ uri: item.image }} style={styles.photo} />
                        <View style={styles.photoOverlay}>
                            <ThemedText style={styles.photoLabel}>{item.label}</ThemedText>
                            <ThemedText style={styles.photoDate}>{item.date}</ThemedText>
                        </View>
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 20,
        marginVertical: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    addButton: {
        fontSize: 13,
        fontWeight: '700',
    },
    scrollContent: {
        gap: 12,
    },
    photoCard: {
        width: 120,
        height: 160,
        borderRadius: 12,
        overflow: 'hidden',
        position: 'relative',
    },
    photo: {
        width: '100%',
        height: '100%',
    },
    photoOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    photoLabel: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    photoDate: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 10,
        fontWeight: '600',
    },
});
