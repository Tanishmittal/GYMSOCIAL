import React from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { TrainerCard } from '@/components/discover/trainer-card';
import { Trainer } from '@/types';

interface TrainersCarouselProps {
    trainers: Trainer[];
}

export function TrainersCarousel({ trainers }: TrainersCarouselProps) {
    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Our Specialist Trainers</ThemedText>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {trainers.map((trainer) => (
                    <TrainerCard key={trainer.id} trainer={trainer} />
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginHorizontal: 20,
        marginBottom: 12,
    },
    scrollContent: {
        paddingHorizontal: 20,
        gap: 12,
    },
});
