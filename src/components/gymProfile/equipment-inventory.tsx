import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

interface EquipmentItem {
    id: string;
    name: string;
    count: string;
}

interface EquipmentInventoryProps {
    equipment: EquipmentItem[];
}

export function EquipmentInventory({ equipment }: EquipmentInventoryProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Equipment Inventory</ThemedText>
            <View style={styles.list}>
                {equipment.map((item) => (
                    <View key={item.id} style={[styles.item, { backgroundColor: cardBg, borderColor }]}>
                        <ThemedText style={styles.itemName}>{item.name}</ThemedText>
                        <ThemedText style={styles.itemCount}>{item.count}</ThemedText>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
        paddingHorizontal: 20,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    list: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        padding: 16,
    },
    item: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    itemName: {
        fontSize: 13,
        fontWeight: '500',
    },
    itemCount: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#667085',
    },
});
