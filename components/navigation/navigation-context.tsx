import React, { createContext, useContext, useState, ReactNode } from 'react';

interface NavigationContextType {
    isSidebarVisible: boolean;
    toggleSidebar: () => void;
    setSidebarVisible: (visible: boolean) => void;
    hideHeader: boolean;
    setHideHeader: (hide: boolean) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export function NavigationProvider({ children }: { children: ReactNode }) {
    const [isSidebarVisible, setSidebarVisible] = useState(false);
    const [hideHeader, setHideHeader] = useState(false);

    const toggleSidebar = () => setSidebarVisible((prev) => !prev);

    return (
        <NavigationContext.Provider value={{
            isSidebarVisible,
            toggleSidebar,
            setSidebarVisible,
            hideHeader,
            setHideHeader
        }}>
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

