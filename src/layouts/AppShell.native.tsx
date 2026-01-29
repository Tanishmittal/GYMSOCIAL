import { useNavigation } from '@/ui-state/navigation-context';
import { GlobalHeader } from '@/widgets/headers';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface AppShellProps {
    children: React.ReactNode;
    headerType?: 'feed' | 'web';
    hideHeaderOnMobile?: boolean;
    rightSidebar?: React.ReactNode | null; // Ignored on native
}

export function AppShell({ children, hideHeaderOnMobile }: AppShellProps) {
    const insets = useSafeAreaInsets();
    const { hideHeader } = useNavigation();

    const shouldHideHeader = hideHeader || hideHeaderOnMobile;

    return (
        <View style={[styles.container, { paddingTop: shouldHideHeader ? insets.top : 0 }]}>
            {!shouldHideHeader && <GlobalHeader />}
            <View style={styles.content}>
                {children}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    content: {
        flex: 1,
    },
});
