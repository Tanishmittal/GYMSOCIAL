import React from 'react';
import { View, Platform, StyleSheet, Pressable, useWindowDimensions } from 'react-native';
import { Sidebar } from './Sidebar.web';
import { RightSidebar } from './RightSidebar.web';
import { WebHeader } from '@/components/headers/web-header.web';
import { FeedHeader } from '@/components/headers/feed-header';
import { NavigationProvider, useNavigation } from './navigation-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface MainLayoutProps {
    children: React.ReactNode;
    headerType?: 'feed' | 'web';
    hideHeaderOnMobile?: boolean;
}

function MainLayoutContent({ children, headerType, hideHeaderOnMobile }: MainLayoutProps) {
    const { width } = useWindowDimensions();
    const { isSidebarVisible, toggleSidebar, hideHeader } = useNavigation();

    const isLargeScreen = width >= 1024;
    const shouldHideHeader = hideHeader || hideHeaderOnMobile;

    return (
        <View style={isLargeScreen ? styles.pageWrapper : { flex: 1 }}>
            {/* 1. Header Layer */}
            {Platform.OS === 'web' && isLargeScreen ? (
                <WebHeader />
            ) : (
                !shouldHideHeader && <FeedHeader />
            )}

            {/* 2. Body Layer */}
            <View style={styles.bodyContainer}>
                {/* Backdrop for overlay sidebar */}
                {Platform.OS === 'web' && isSidebarVisible && !isLargeScreen && (
                    <Pressable
                        style={styles.backdrop}
                        onPress={toggleSidebar}
                    />
                )}

                {Platform.OS === 'web' && <Sidebar />}

                <View style={styles.content}>
                    {children}
                </View>

                {Platform.OS === 'web' && <RightSidebar />}
            </View>
        </View>
    );
}

export function MainLayout({ children, headerType, hideHeaderOnMobile }: MainLayoutProps) {
    return (
        <MainLayoutContent
            headerType={headerType}
            hideHeaderOnMobile={hideHeaderOnMobile}
        >
            {children}
        </MainLayoutContent>
    );
}

const styles = StyleSheet.create({
    pageWrapper: {
        flex: 1,
        paddingHorizontal: '5%',
        backgroundColor: '#fff',
    },
    bodyContainer: {
        flex: 1,
        flexDirection: Platform.OS === 'web' ? 'row' : 'column',
        maxWidth: 1600,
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
        zIndex: 90,
    },
});
