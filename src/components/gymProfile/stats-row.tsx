import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

interface StatsRowProps {
    followers: string;
    classesCount: number;
    access: string;
}

export function StatsRow({ followers, classesCount, access }: StatsRowProps) {
    const borderColor = useThemeColor({}, 'border');

    return (
        <View style={[styles.container, { borderTopColor: borderColor, borderBottomColor: borderColor }]}>
            <View style={styles.statItem}>
                <ThemedText style={styles.value}>{followers}</ThemedText>
                <ThemedText style={styles.label}>FOLLOWERS</ThemedText>
            </View>

            <View style={[styles.statItem, styles.borderLeft, { borderLeftColor: borderColor }]}>
                <ThemedText style={styles.value}>{classesCount}</ThemedText>
                <ThemedText style={styles.label}>CLASSES</ThemedText>
            </View>

            <View style={[styles.statItem, styles.borderLeft, { borderLeftColor: borderColor }]}>
                <ThemedText style={styles.value}>{access}</ThemedText>
                <ThemedText style={styles.label}>ACCESS</ThemedText>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 20,
        marginHorizontal: 20,
        marginTop: 20,
        borderTopWidth: 1,
        borderBottomWidth: 1,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    borderLeft: {
        borderLeftWidth: 1,
    },
    value: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    label: {
        fontSize: 10,
        fontWeight: '600',
        color: '#667085',
        marginTop: 4,
    },
});
