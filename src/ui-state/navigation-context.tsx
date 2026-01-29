/**
 * UI State Layer
 * - Global UI state only (sidebar, modals, theme)
 * - No page-local state here
 */

import React, { createContext, ReactNode, useContext, useState } from 'react';

interface NavigationContextType {
    isSidebarVisible: boolean;
    toggleSidebar: () => void;
    setSidebarVisible: (visible: boolean) => void;
    hideHeader: boolean;
    setHideHeader: (hide: boolean) => void;
    isChatOpen: boolean;
    setChatOpen: (open: boolean) => void;
    activeConvoId: string | null;
    setActiveConvoId: (id: string | null) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export function NavigationProvider({ children }: { children: ReactNode }) {
    const [isSidebarVisible, setSidebarVisible] = useState(false);
    const [hideHeader, setHideHeader] = useState(false);
    const [isChatOpen, setChatOpen] = useState(false);
    const [activeConvoId, setActiveConvoId] = useState<string | null>(null);

    const value = React.useMemo(() => ({
        isSidebarVisible,
        toggleSidebar: () => setSidebarVisible((prev) => !prev),
        setSidebarVisible,
        hideHeader,
        setHideHeader,
        isChatOpen,
        setChatOpen,
        activeConvoId,
        setActiveConvoId
    }), [isSidebarVisible, hideHeader, isChatOpen, activeConvoId]);

    return (
        <NavigationContext.Provider value={value}>
            {children}
        </NavigationContext.Provider>
    );
}

export function useNavigation() {
    const context = useContext(NavigationContext);
    if (context === undefined) {
        throw new Error('useNavigation must be used within a NavigationProvider');
    }
    return context;
}

