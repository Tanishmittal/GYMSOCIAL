import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

/**
 * Lightweight empty/error state with optional action.
 * Keeps layout reusable across lists and screens.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onActionPress,
  style
}) => {
  const border = useThemeColor({}, 'border');
  const text = useThemeColor({}, 'text');
  const card = useThemeColor({}, 'card');
  const primary = useThemeColor({}, 'primary');

  return (
    <ThemedView style={[styles.container, { borderColor: border, backgroundColor: card }, style]}>
      <ThemedText style={[styles.title, { color: text }]}>{title}</ThemedText>
      {description ? (
        <ThemedText style={styles.description}>{description}</ThemedText>
      ) : null}
      {actionLabel && onActionPress ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={[styles.actionButton, { backgroundColor: primary }]}
          onPress={onActionPress}
          hitSlop={8}
        >
          <ThemedText style={styles.actionText}>{actionLabel}</ThemedText>
        </TouchableOpacity>
      ) : null}
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    alignItems: 'flex-start',
    gap: 8
  },
  title: {
    fontSize: 16,
    fontWeight: '800'
  },
  description: {
    fontSize: 14,
    opacity: 0.8
  },
  actionButton: {
    marginTop: 4,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10
  },
  actionText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14
  }
});
