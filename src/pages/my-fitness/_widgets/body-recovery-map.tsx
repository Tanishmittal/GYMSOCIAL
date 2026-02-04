import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

// Simplified SVG paths for demonstration. In a real app, these would be detailed vector paths.
const MUSCLE_PATHS = {
    chest: "M50,40 Q60,50 50,60 Q40,50 50,40",
    abs: "M45,65 Q55,65 55,85 Q45,85 45,65",
    quads_l: "M35,90 Q45,90 40,130 Q30,130 35,90",
    quads_r: "M65,90 Q55,90 60,130 Q70,130 65,90",
    shoulders_l: "M30,40 Q40,35 35,55 Q25,50 30,40",
    shoulders_r: "M70,40 Q60,35 65,55 Q75,50 70,40",
};

interface FatigueData {
    label: string;
    value: number; // 0-100 (0=Fresh, 100=Exhausted)
}

interface BodyRecoveryMapProps {
    fatigueData: FatigueData[];
}

export function BodyRecoveryMap({ fatigueData }: BodyRecoveryMapProps) {
    const [view, setView] = useState<'FRONT' | 'BACK'>('FRONT');
    const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);

    const cardBg = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');

    const getMuscleColor = (label: string) => {
        const muscle = fatigueData.find(f => f.label.toLowerCase().includes(label));
        const fatigue = muscle ? muscle.value : 0;

        if (fatigue > 80) return '#F04438'; // Red (Exhausted)
        if (fatigue > 40) return '#FDB022'; // Orange (Moderate)
        return '#12B76A'; // Green (Fresh)
    };

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: useThemeColor({}, 'border') }]}>
            <View style={styles.header}>
                <View>
                    <ThemedText style={styles.title}>Recovery Status</ThemedText>
                    <ThemedText style={[styles.subtitle, { color: secondaryColor }]}>
                        Tap muscle for details
                    </ThemedText>
                </View>

                <View style={styles.viewToggle}>
                    <Pressable
                        style={[styles.toggleBtn, view === 'FRONT' && styles.activeToggle]}
                        onPress={() => setView('FRONT')}
                    >
                        <ThemedText style={[styles.toggleText, view === 'FRONT' && styles.activeToggleText]}>Front</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.toggleBtn, view === 'BACK' && styles.activeToggle]}
                        onPress={() => setView('BACK')}
                    >
                        <ThemedText style={[styles.toggleText, view === 'BACK' && styles.activeToggleText]}>Back</ThemedText>
                    </Pressable>
                </View>
            </View>

            <View style={styles.mapContainer}>
                {/* 
                 * In a full implementation, this uses a robust SVG of the human body.
                 * For this demo, we mock the visualization with a schematic representation.
                 */}
                <Svg height="200" width="100%" viewBox="0 0 100 150">
                    {/* Placeholder Silhouette */}
                    <Path
                        d="M50,10 Q65,10 70,25 Q80,25 85,45 Q75,55 70,50 Q70,90 70,90 Q75,130 65,140 Q55,130 50,95 Q45,130 35,140 Q25,130 30,90 Q30,90 30,50 Q25,55 15,45 Q20,25 30,25 Q35,10 50,10 Z"
                        fill={useThemeColor({}, 'background')}
                        stroke={useThemeColor({}, 'border')}
                        strokeWidth="1"
                    />

                    {/* Muscle Groups Overlays */}
                    {Object.entries(MUSCLE_PATHS).map(([key, d]) => (
                        <Path
                            key={key}
                            d={d}
                            fill={getMuscleColor(key)}
                            opacity={0.6}
                            onPress={() => setSelectedMuscle(key)}
                        />
                    ))}
                </Svg>

                {/* Status Indicator Overlay */}
                {selectedMuscle && (
                    <View style={[styles.statusTooltip, { backgroundColor: '#101828CC' }]}>
                        <ThemedText style={styles.tooltipTitle}>
                            {selectedMuscle.toUpperCase().replace('_', ' ')}
                        </ThemedText>
                        <ThemedText style={[styles.tooltipValue, { color: getMuscleColor(selectedMuscle) }]}>
                            {getMuscleColor(selectedMuscle) === '#F04438' ? 'Fatigued' : 'Recovered'}
                        </ThemedText>
                    </View>
                )}
            </View>

            <View style={styles.legend}>
                <View style={styles.legendItem}>
                    <View style={[styles.dot, { backgroundColor: '#12B76A' }]} />
                    <ThemedText style={[styles.legendText, { color: secondaryColor }]}>Fresh</ThemedText>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.dot, { backgroundColor: '#FDB022' }]} />
                    <ThemedText style={[styles.legendText, { color: secondaryColor }]}>Recov.</ThemedText>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.dot, { backgroundColor: '#F04438' }]} />
                    <ThemedText style={[styles.legendText, { color: secondaryColor }]}>Sore</ThemedText>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 24,
        padding: 16,
        borderWidth: 1,
        marginBottom: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
    },
    subtitle: {
        fontSize: 12,
        marginTop: 2,
    },
    viewToggle: {
        flexDirection: 'row',
        backgroundColor: '#F2F4F7', // fallback
        borderRadius: 8,
        padding: 2,
    },
    toggleBtn: {
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 6,
    },
    activeToggle: {
        backgroundColor: '#FFF',
        elevation: 1,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    toggleText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#667085',
    },
    activeToggleText: {
        color: '#101828',
        fontWeight: '700',
    },
    mapContainer: {
        height: 200,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    statusTooltip: {
        position: 'absolute',
        top: 10,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        alignItems: 'center',
    },
    tooltipTitle: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
    tooltipValue: {
        fontSize: 11,
        fontWeight: '600',
    },
    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 16,
        marginTop: 10,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    legendText: {
        fontSize: 12,
        fontWeight: '600',
    },
});
