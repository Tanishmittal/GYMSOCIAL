import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Pressable, TextInput, ScrollView, Switch } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@/components/navigation/navigation-context';
import { PostHeader } from '@/components/headers/post-header';

export default function PostScreen() {
    const insets = useSafeAreaInsets();
    const { setHideHeader } = useNavigation();
    const [caption, setCaption] = useState('');
    const [isPR, setIsPR] = useState(false);

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');

    // Hide global header
    useEffect(() => {
        setHideHeader(true);
        return () => setHideHeader(false);
    }, [setHideHeader]);

    const OptionRow = ({ icon, iconColor, title, subtitle }: {
        icon: string;
        iconColor: string;
        title: string;
        subtitle?: string;
    }) => (
        <Pressable style={[styles.optionRow, { backgroundColor: cardBg, borderColor: border, flex: 1, minWidth: '1%' }]}>
            <View style={[styles.optionIcon, { backgroundColor: iconColor + '20', marginRight: 0, marginBottom: 8 }]}>
                <IconSymbol name={icon as any} size={20} color={iconColor} />
            </View>
            <ThemedText style={[styles.optionTitle, { color: textColor }]}>{title}</ThemedText>
        </Pressable>
    );

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            <PostHeader onClose={() => setHideHeader(false)} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Add Media Section */}
                <View style={[styles.mediaSection, { backgroundColor: cardBg, borderColor: border }]}>

                    <ThemedText style={[styles.mediaSubtitle, { color: secondaryColor }]}>
                        Drag and Drop or upload media
                    </ThemedText>
                    <Pressable style={[styles.selectFilesButton, { borderColor: border }]}>
                        <ThemedText style={[styles.selectFilesText, { color: textColor }]}>Select Files</ThemedText>
                    </Pressable>
                </View>

                {/* Caption Input */}
                <View style={[styles.captionContainer, { backgroundColor: cardBg, borderColor: border }]}>
                    <TextInput
                        style={[styles.captionInput, { color: textColor }]}
                        placeholder="Write a caption... how was your session?"
                        placeholderTextColor={secondaryColor}
                        multiline
                        value={caption}
                        onChangeText={setCaption}
                    />
                </View>

                {/* Options */}
                <View style={styles.optionsContainer}>
                    <OptionRow
                        icon="dumbbell.fill"
                        iconColor="#4ECDC4"
                        title="Tag a Workout"
                    />

                    <OptionRow
                        icon="mappin.circle.fill"
                        iconColor="#FF6B6B"
                        title="Mark as PR (i)"
                    />

                    <OptionRow
                        icon="location.fill"
                        iconColor="#4ECDC4"
                        title="Add Location"
                    />

                    <OptionRow
                        icon="person.2.fill"
                        iconColor="#667085"
                        title="Tag Friends"
                    />
                </View>

                <Pressable style={[styles.postButton, { backgroundColor: accentColor }]}>
                    <ThemedText style={styles.postButtonText}>Post</ThemedText>
                </Pressable>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        gap: 16,
    },
    mediaSection: {
        padding: 32,
        borderRadius: 16,
        borderWidth: 2,
        alignItems: 'center',
    },
    mediaIconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        position: 'relative',
    },
    mediaBadge: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    mediaTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 8,
    },
    mediaSubtitle: {
        fontSize: 13,
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 18,
    },
    selectFilesButton: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 24,
        borderWidth: 2,
    },
    selectFilesText: {
        fontSize: 14,
        fontWeight: '600',
    },
    captionContainer: {
        borderRadius: 16,
        borderWidth: 2,
        padding: 16,
        minHeight: 100,
    },
    captionInput: {
        fontSize: 15,
        lineHeight: 22,
    },
    optionsContainer: {
        gap: 12,
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    optionRow: {
        flexDirection: 'column',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        borderWidth: 2,
    },
    optionIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    optionTitle: {
        fontSize: 15,
        fontWeight: '600',
        alignSelf: 'center',
    },
    optionSubtitle: {
        fontSize: 12,
        marginTop: 2,
    },
    postButton: {
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 16,
    },
    postButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
