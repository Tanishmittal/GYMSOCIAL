import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';

interface RoutineCardProps {
    title: string;
    exercisesCount: number;
    lastPerformed?: string;
    onPress?: () => void;
}

export function RoutineCard({ title, exercisesCount, lastPerformed, onPress }: RoutineCardProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <TouchableOpacity
            style={[styles.container, { backgroundColor: cardColor, borderColor }]}
            onPress={onPress}
        >
            <View style={[styles.iconContainer, { backgroundColor: primaryColor + '10' }]}>
                <Ionicons name="barbell-outline" size={24} color={primaryColor} />
            </View>

            <View style={styles.content}>
                <ThemedText style={styles.title}>{title}</ThemedText>
                <ThemedText style={[styles.meta, { color: secondaryText }]}>
                    {exercisesCount} exercises
                </ThemedText>
                {lastPerformed && (
                    <ThemedText style={[styles.lastPerformed, { color: secondaryText }]}>
                        Last: {lastPerformed}
                    </ThemedText>
                )}
            </View>

            <TouchableOpacity style={styles.moreButton}>
                <Ionicons name="ellipsis-horizontal" size={20} color={secondaryText} />
            </TouchableOpacity>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 180,
        height: 160,
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
        marginRight: 12,
        justifyContent: 'space-between',
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        marginTop: 12,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    meta: {
        fontSize: 12,
        marginTop: 2,
    },
    lastPerformed: {
        fontSize: 11,
        marginTop: 4,
        fontStyle: 'italic',
    },
    moreButton: {
        position: 'absolute',
        top: 12,
        right: 12,
        padding: 4,
    }
});
