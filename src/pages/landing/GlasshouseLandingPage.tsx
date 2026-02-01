import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

// Local Widgets
import { Header, HeroSplit } from './_widgets';

// Pages
import { LoginPage } from '@/pages/auth/LoginPage';

export function GlasshouseLandingPage() {
    const [authModalVisible, setAuthModalVisible] = useState(false);
    const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

    const openAuth = (mode: 'login' | 'signup') => {
        setAuthMode(mode);
        setAuthModalVisible(true);
    };

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            <Header onLoginClick={(mode) => openAuth(mode || 'login')} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                <HeroSplit onJoinClick={() => openAuth('signup')} />
            </ScrollView>

            {/* Embedded Auth Modal */}
            <Modal
                visible={authModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setAuthModalVisible(false)}
            >
                <LoginPage
                    onClose={() => setAuthModalVisible(false)}
                    initialMode={authMode}
                />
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
