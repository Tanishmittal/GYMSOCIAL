import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

// Local Components
import { LoginPage } from '@/pages/auth/LoginPage';
import { useState } from 'react';
import { Modal } from 'react-native';
import { Header } from './Header';
import { HeroSplit } from './HeroSplit';

export default function SocialGlasshouse() {
    const [authModalVisible, setAuthModalVisible] = useState(false);

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            <Header onLoginClick={() => setAuthModalVisible(true)} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                <HeroSplit />
            </ScrollView>

            {/* Embedded Auth Modal */}
            <Modal
                visible={authModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setAuthModalVisible(false)}
            >
                <LoginPage onClose={() => setAuthModalVisible(false)} />
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        paddingBottom: 0,
    }
});
