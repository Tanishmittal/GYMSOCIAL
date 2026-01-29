import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class GlobalErrorBoundaryComponent extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo);
    }

    private handleRetry = () => {
        this.setState({ hasError: false, error: null });
    };

    public render() {
        if (this.state.hasError) {
            return <ErrorFallback error={this.state.error} onRetry={this.handleRetry} />;
        }

        return this.props.children;
    }
}

function ErrorFallback({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
    const backgroundColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');
    const primaryColor = useThemeColor({}, 'primary');

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <ThemedText style={[styles.title, { color: textColor }]}>Oops!</ThemedText>
            <ThemedText style={[styles.subtitle, { color: textColor }]}>Something went wrong.</ThemedText>
            <ThemedText style={styles.errorText}>{error?.message}</ThemedText>

            <TouchableOpacity
                style={[styles.button, { backgroundColor: primaryColor }]}
                onPress={onRetry}
            >
                <ThemedText style={styles.buttonText}>Try Again</ThemedText>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 18,
        opacity: 0.8,
        marginBottom: 24,
    },
    errorText: {
        fontSize: 14,
        color: '#F04438',
        marginBottom: 32,
        textAlign: 'center',
        opacity: 0.8,
    },
    button: {
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 12,
    },
    buttonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
});
