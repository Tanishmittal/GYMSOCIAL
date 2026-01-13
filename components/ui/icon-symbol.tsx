import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import AntDesign from '@expo/vector-icons/AntDesign';
import { SymbolWeight, SymbolViewProps } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

// Define the mapping structure to support multiple icon families
type IconMappingItem =
  | { family: 'MaterialIcons'; name: ComponentProps<typeof MaterialIcons>['name'] }
  | { family: 'FontAwesome6'; name: ComponentProps<typeof FontAwesome6>['name'] }
  | { family: 'AntDesign'; name: ComponentProps<typeof AntDesign>['name'] };

type IconSymbolName = keyof typeof MAPPING;

const MAPPING = {
  'house.fill': { family: 'MaterialIcons', name: 'home' },
  'paperplane.fill': { family: 'FontAwesome6', name: 'paper-plane' },
  'chevron.left.forwardslash.chevron.right': { family: 'MaterialIcons', name: 'code' },
  'chevron.right': { family: 'MaterialIcons', name: 'chevron-right' },
  'plus.fill': { family: 'FontAwesome6', name: 'plus-square' },
  'search': { family: 'MaterialIcons', name: 'search' },
  'bell.fill': { family: 'MaterialIcons', name: 'notifications-none' },
  'dumbbell.fill': { family: 'MaterialIcons', name: 'fitness-center' },
  'plus.circle.fill': { family: 'MaterialIcons', name: 'add-circle' },
  'chart.bar.fill': { family: 'MaterialIcons', name: 'bar-chart' },
  'heart.fill': { family: 'MaterialIcons', name: 'favorite' },
  'bubble.left.fill': { family: 'MaterialIcons', name: 'chat-bubble' },
  'arrowshape.turn.up.right.fill': { family: 'MaterialIcons', name: 'share' },
  'bookmark.fill': { family: 'MaterialIcons', name: 'bookmark' },
  'ellipsis': { family: 'MaterialIcons', name: 'more-horiz' },
  'person.fill': { family: 'MaterialIcons', name: 'person' },
  'hand.raised.fill': { family: 'MaterialIcons', name: 'front-hand' },
  'message.fill': { family: 'MaterialIcons', name: 'chat-bubble-outline' },
  'share.fill': { family: 'MaterialIcons', name: 'share' },
  'checkmark.seal.fill': { family: 'MaterialIcons', name: 'verified' },
  'bolt.fill': { family: 'MaterialIcons', name: 'electric-bolt' },
  'ruler.fill': { family: 'MaterialIcons', name: 'straighten' },
  'menu': { family: 'AntDesign', name: 'menu' },
  'xmark': { family: 'MaterialIcons', name: 'close' },
} as const;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons or FontAwesome on Web/Android.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  const icon = (MAPPING as Record<string, IconMappingItem>)[name];

  if (!icon) return null;

  if (icon.family === 'FontAwesome6') {
    return <FontAwesome6 color={color} size={size} name={icon.name as any} style={style} />;
  }

  if (icon.family === 'AntDesign') {
    return <AntDesign color={color} size={size} name={icon.name as any} style={style} />;
  }

  return <MaterialIcons color={color} size={size} name={icon.name as any} style={style} />;
}
