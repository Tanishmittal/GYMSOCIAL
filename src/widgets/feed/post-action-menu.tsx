import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ActionItem {
    label: string;
    icon: IconSymbolName;
    color?: string;
    onPress: () => void;
}

interface PostActionMenuProps {
    isVisible: boolean;
    onClose: () => void;
}

export function PostActionMenu({ isVisible, onClose }: PostActionMenuProps) {
    const insets = useSafeAreaInsets();
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const dangerColor = '#F04438';

    const actions: ActionItem[] = [
        { label: 'Share Post', icon: 'share.fill', onPress: () => console.log('Share') },
        { label: 'Copy Link', icon: 'link', onPress: () => console.log('Copy Link') },
        { label: 'Mute User', icon: 'speaker.slash.fill', onPress: () => console.log('Mute') },
        { label: 'Report Post', icon: 'flag.fill', color: dangerColor, onPress: () => console.log('Report') },
    ];

    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <ThemedView style={[styles.sheetContainer, { paddingBottom: insets.bottom + 20 }]}>
                    <View style={styles.handle} />

                    <View style={styles.actionList}>
                        {actions.map((action, index) => (
                            <TouchableOpacity
                                key={index}
                                style={[
                                    styles.actionItem,
                                    { borderBottomColor: borderColor },
                                    index === actions.length - 1 && { borderBottomWidth: 0 }
                                ]}
                                onPress={() => {
                                    action.onPress();
                                    onClose();
                                }}
                            >
                                <IconSymbol name={action.icon} size={20} color={action.color || secondaryColor} />
                                <ThemedText style={[styles.actionLabel, action.color && { color: action.color }]}>
                                    {action.label}
                                </ThemedText>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity
                        style={[styles.cancelButton, { backgroundColor: 'rgba(150, 150, 150, 0.1)' }]}
                        onPress={onClose}
                    >
                        <ThemedText style={styles.cancelText}>Cancel</ThemedText>
                    </TouchableOpacity>
                </ThemedView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    sheetContainer: {
        paddingHorizontal: 20,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
    },
    handle: {
        width: 40,
        height: 5,
        backgroundColor: 'rgba(150, 150, 150, 0.3)',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 20,
    },
    actionList: {
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: 'rgba(150, 150, 150, 0.05)',
        marginBottom: 12,
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
    },
    actionLabel: {
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 12,
    },
    cancelButton: {
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 16,
        fontWeight: 'bold',
    }
});
