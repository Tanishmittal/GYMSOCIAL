import { Platform } from 'react-native';

const tintColorLight = '#000000';
const tintColorDark = '#FFFFFF';

export const Colors = {
  light: {
    text: '#000000',
    background: '#FFFFFF',
    tint: tintColorLight,
    icon: '#737373',
    tabIconDefault: '#737373',
    tabIconSelected: tintColorLight,
    primary: '#000000',
    secondary: '#737373',
    accent: '#000000',
    card: '#FFFFFF',
    border: '#E5E5E5',
    notification: '#000000',
    highFive: '#000000',
    badgeText: '#000000',
    badgeBg: '#F5F5F5',
  },
  dark: {
    text: '#FFFFFF',
    background: '#000000',
    tint: tintColorDark,
    icon: '#A3A3A3',
    tabIconDefault: '#A3A3A3',
    tabIconSelected: tintColorDark,
    primary: '#FFFFFF',
    secondary: '#A3A3A3',
    accent: '#FFFFFF',
    card: '#121212',
    border: '#262626',
    notification: '#FFFFFF',
    highFive: '#FFFFFF',
    badgeText: '#FFFFFF',
    badgeBg: '#262626',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
