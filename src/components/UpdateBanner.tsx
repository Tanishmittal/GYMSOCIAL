import React from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Updates from 'expo-updates';

/**
 * Sleek floating pill at the top of the screen that informs
 * the user when an Over-The-Air (OTA) update is downloading or ready to install.
 */
export function UpdateBanner() {
    const insets = useSafeAreaInsets();
    const { isDownloading, isUpdatePending } = Updates.useUpdates();

    // In local dev/Expo Go, expo-updates is disabled. Only render in release/production.
    if (!Updates.isEnabled) {
        return null;
    }

    // Nothing to show if no update is currently downloading or pending
    if (!isDownloading && !isUpdatePending) {
        return null;
    }

    const handleReload = async () => {
        try {
            await Updates.reloadAsync();
        } catch (error) {
            console.error('[Updates] Failed to reload:', error);
        }
    };

    return (
        <View
            pointerEvents="box-none"
            style={[styles.container, { top: Math.max(insets.top, 12) + 6 }]}
        >
            <View style={styles.pill}>
                {isDownloading ? (
                    <View style={styles.contentRow}>
                        <ActivityIndicator size="small" color="#FF6B00" />
                        <Text style={styles.text}>Downloading update...</Text>
                    </View>
                ) : isUpdatePending ? (
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleReload}
                        style={styles.contentRow}
                    >
                        <View style={styles.dot} />
                        <Text style={styles.text}>Update ready!</Text>
                        <View style={styles.button}>
                            <Text style={styles.buttonText}>Restart</Text>
                        </View>
                    </TouchableOpacity>
                ) : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 9999,
        alignItems: 'center',
    },
    pill: {
        backgroundColor: '#1C1C1E',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#34C759', // Green indicator
    },
    text: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '600',
    },
    button: {
        backgroundColor: '#FF6B00',
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 12,
        marginLeft: 4,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
    },
});
