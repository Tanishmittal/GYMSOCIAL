import { StyleSheet } from 'react-native';

export const settingsRowStyles = StyleSheet.create({
    row: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingVertical: 10, paddingHorizontal: 20, borderBottomWidth: StyleSheet.hairlineWidth,
        minHeight: 54,
    },
    rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    iconContainer: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
    label: { fontSize: 16, fontWeight: '600' },
});
