import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Trainer } from '@/types';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

import { useRouter } from 'expo-router';

interface TrainerCardProps {
    trainer: Trainer;
    fullWidth?: boolean;
}

export function TrainerCard({ trainer, fullWidth }: TrainerCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const router = useRouter();

    const handlePress = () => {
        router.push({ pathname: '/trainer/[id]', params: { id: trainer.id } });
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            style={[
                styles.container,
                { backgroundColor: cardBg, borderColor },
                fullWidth && styles.fullWidth
            ]}
        >
            <Image
                source={{ uri: trainer.avatar }}
                style={[styles.avatar, fullWidth && styles.avatarFullWidth]}
            />
            <View style={{ flex: 1, alignItems: fullWidth ? 'flex-start' : 'center' }}>
                <ThemedText style={[styles.name, fullWidth && { textAlign: 'left' }]}>{trainer.name}</ThemedText>
                <ThemedText style={[styles.specialty, { color: secondaryColor }, fullWidth && { textAlign: 'left' }]}>{trainer.specialty}</ThemedText>
                <View style={[styles.ratingRow, { backgroundColor: '#F2F4F7' }]}>
                    <IconSymbol name="star.fill" size={12} color="#FF9500" />
                    <ThemedText style={styles.rating}>{trainer.rating}</ThemedText>
                </View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 140,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        marginRight: 12,
    },
    fullWidth: {
        width: '100%',
        marginRight: 0,
        marginBottom: 16,
        flexDirection: 'row',
        padding: 12,
        alignItems: 'center',
    },
    avatar: {
        width: 70,
        height: 70,
        borderRadius: 35,
        marginBottom: 12,
    },
    avatarFullWidth: {
        marginBottom: 0,
        marginRight: 16,
    },
    name: {
        fontSize: 14,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    specialty: {
        fontSize: 12,
        marginBottom: 8,
        textAlign: 'center',
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    rating: {
        fontSize: 12,
        fontWeight: 'bold',
    },
});
