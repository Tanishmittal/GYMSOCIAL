import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ActionItem {
    label: string;
    icon: IconSymbolName;
    color?: string;
    onPress: () => void;
    confirmation?: string;
    disabled?: boolean;
}

interface PostActionMenuProps {
    isVisible: boolean;
    onClose: () => void;
    actions: ActionItem[];
}

export function PostActionMenu({ isVisible, onClose, actions }: PostActionMenuProps) {
    const insets = useSafeAreaInsets();
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardColor = useThemeColor({}, 'card');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const [pendingAction, setPendingAction] = React.useState<ActionItem | null>(null);
    const close = () => {
        setPendingAction(null);
        onClose();
    };

    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={close}
        >
            <View style={[styles.overlay, pendingAction && styles.centeredOverlay]}>
                <Pressable style={styles.backdrop} onPress={close} accessibilityElementsHidden importantForAccessibility="no" />
                {pendingAction ? (
                    <View style={[styles.dialog, { backgroundColor: cardColor, borderColor }]} accessibilityViewIsModal>
                        <ThemedText accessibilityRole="header" style={styles.dialogTitle}>Report post?</ThemedText>
                        <ThemedText style={{ color: secondaryColor }}>{pendingAction.confirmation}</ThemedText>
                        <View style={styles.dialogActions}>
                            <TouchableOpacity accessibilityRole="button" style={[styles.dialogButton, { backgroundColor: badgeBg }]} onPress={close}>
                                <ThemedText style={styles.cancelText}>Cancel</ThemedText>
                            </TouchableOpacity>
                            <TouchableOpacity accessibilityRole="button" style={[styles.dialogButton, styles.reportButton]} onPress={() => {
                                const action = pendingAction;
                                close();
                                action.onPress();
                            }}>
                                <ThemedText style={[styles.cancelText, styles.reportLabel]}>Report</ThemedText>
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : <ThemedView style={[styles.sheetContainer, { paddingBottom: insets.bottom + 20 }]}>
                    <View style={styles.handle} />

                    <View style={styles.actionList}>
                        {actions.map((action, index) => (
                            <TouchableOpacity
                                key={index}
                                disabled={action.disabled}
                                accessibilityRole="button"
                                accessibilityState={{ disabled: action.disabled }}
                                style={[
                                    styles.actionItem,
                                    { borderBottomColor: borderColor },
                                    index === actions.length - 1 && { borderBottomWidth: 0 }
                                ]}
                                onPress={() => {
                                    if (action.confirmation) {
                                        setPendingAction(action);
                                        return;
                                    }
                                    action.onPress();
                                    close();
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
                        onPress={close}
                    >
                        <ThemedText style={styles.cancelText}>Cancel</ThemedText>
                    </TouchableOpacity>
                </ThemedView>}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    centeredOverlay: {
        justifyContent: 'center',
    },
    dialog: {
        alignSelf: 'center',
        width: '88%',
        maxWidth: 400,
        padding: 20,
        gap: 12,
        borderWidth: 1,
        borderRadius: 20,
    },
    dialogTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    dialogActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 8,
    },
    dialogButton: {
        flex: 1,
        minHeight: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    reportButton: {
        backgroundColor: '#B42318',
    },
    reportLabel: {
        color: '#fff',
    },
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFill,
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
