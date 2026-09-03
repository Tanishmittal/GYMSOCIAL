import { BREAKPOINTS, LAYOUT, Z_INDEX } from '@/constants/layout';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useNavigation } from '@/ui-state/navigation-context';
import { GlobalHeader } from '@/widgets/headers';
import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RightSidebar } from './RightSidebar.web';
import { Sidebar } from './Sidebar.web';

/**
 * AppShell
 * - Layout & platform structure only
 * - No data fetching
 * - No business logic
 */

interface AppShellProps {
    children: React.ReactNode;
    headerType?: 'feed' | 'web';
    hideHeaderOnMobile?: boolean;
    rightSidebar?: React.ReactNode | null;
    ignoreSafeArea?: boolean;
    background?: React.ReactNode;
}

function AppShellContent({ children, headerType, hideHeaderOnMobile, rightSidebar, ignoreSafeArea, background }: AppShellProps) {
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const { isSidebarVisible, toggleSidebar, hideHeader } = useNavigation();

    const isDesktop = width >= BREAKPOINTS.DESKTOP;
    const isWide = width >= BREAKPOINTS.WIDE;
    const shouldHideHeader = hideHeader || (hideHeaderOnMobile && !isDesktop);
    const backgroundColor = useThemeColor({}, 'background');

    const renderHeader = () => {
        if (shouldHideHeader) return null;
        return <GlobalHeader />;
    };

    const renderRightSidebar = () => {
        if (!isWide || rightSidebar === null) return null;
        return <RightSidebar>{rightSidebar}</RightSidebar>;
    };

    const topPadding = shouldHideHeader && !ignoreSafeArea ? insets.top : 0;

    return (
        <View style={[
            isDesktop ? [styles.pageWrapper, { backgroundColor }] : { flex: 1 },
            { paddingTop: topPadding }
        ]}>
            {background}
            {/* 1. Header Layer */}
            {renderHeader()}

            {/* 2. Body Layer */}
            <View style={styles.bodyContainer}>
                {/* Backdrop for overlay sidebar on mobile web */}
                {isSidebarVisible && !isDesktop && (
                    <Pressable
                        style={[styles.backdrop, { zIndex: Z_INDEX.BACKDROP }]}
                        onPress={toggleSidebar}
                    />
                )}

                <Sidebar />

                <View style={styles.content}>
                    {children}
                </View>

                {renderRightSidebar()}
            </View>
        </View>
    );
}

export function AppShell({ children, headerType, hideHeaderOnMobile, rightSidebar, ignoreSafeArea, background }: AppShellProps) {
    return (
        <AppShellContent
            headerType={headerType}
            hideHeaderOnMobile={hideHeaderOnMobile}
            rightSidebar={rightSidebar}
            ignoreSafeArea={ignoreSafeArea}
            background={background}
        >
            {children}
        </AppShellContent>
    );
}

const styles = StyleSheet.create({
    pageWrapper: {
        flex: 1,
        paddingHorizontal: '5%',
    },
    bodyContainer: {
        flex: 1,
        flexDirection: 'row',
        maxWidth: LAYOUT.MAX_CONTENT_WIDTH,
        alignSelf: 'center',
        width: '100%',
    },
    content: {
        flex: 1,
    },
    backdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
});
