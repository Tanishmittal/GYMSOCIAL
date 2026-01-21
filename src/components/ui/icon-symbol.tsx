import AntDesign from '@expo/vector-icons/AntDesign';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight } from 'expo-symbols';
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
  'chevron.left': { family: 'MaterialIcons', name: 'chevron-left' },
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
  'magnifyingglass': { family: 'MaterialIcons', name: 'search' },
  'compass.fill': { family: 'MaterialIcons', name: 'explore' },
  'hot-tub': { family: 'MaterialIcons', name: 'hot-tub' },
  'local-bar': { family: 'MaterialIcons', name: 'local-bar' },
  'shower': { family: 'MaterialIcons', name: 'shower' },
  'wifi': { family: 'MaterialIcons', name: 'wifi' },
  'pool': { family: 'MaterialIcons', name: 'pool' },
  'fitness-center': { family: 'MaterialIcons', name: 'fitness-center' },
  'star.fill': { family: 'MaterialIcons', name: 'star' },
  'chevron.down': { family: 'MaterialIcons', name: 'keyboard-arrow-down' },
  'chevron.up': { family: 'MaterialIcons', name: 'keyboard-arrow-up' },
  'heart': { family: 'MaterialIcons', name: 'favorite-border' },
  'square.and.arrow.up': { family: 'MaterialIcons', name: 'ios-share' },
  'sun.max.fill': { family: 'MaterialIcons', name: 'light-mode' },
  'star.square.fill': { family: 'MaterialIcons', name: 'stars' },
  'shield.fill': { family: 'MaterialIcons', name: 'shield' },
  'person.badge.plus': { family: 'MaterialIcons', name: 'person-add-alt-1' },
  'square.grid.3x3.fill': { family: 'MaterialIcons', name: 'grid-view' },
  'play.circle.fill': { family: 'MaterialIcons', name: 'play-circle' },
  'square.fill.on.square.fill': { family: 'MaterialIcons', name: 'filter-none' },
  'play.fill': { family: 'MaterialIcons', name: 'play-arrow' },
  'mappin.and.ellipse': { family: 'MaterialIcons', name: 'location-on' },
  'plus': { family: 'MaterialIcons', name: 'add' },
  'medal.fill': { family: 'MaterialIcons', name: 'military-tech' },
  'timer': { family: 'MaterialIcons', name: 'timer' },
  'checkmark': { family: 'MaterialIcons', name: 'check' },
  'pause.fill': { family: 'MaterialIcons', name: 'pause' },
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
  const icon = MAPPING[name];

  if (!icon) return null;

  // Use switch for better type narrowing
  switch (icon.family) {
    case 'FontAwesome6':
      return <FontAwesome6 color={color} size={size} name={icon.name} style={style} />;
    case 'AntDesign':
      return <AntDesign color={color} size={size} name={icon.name} style={style} />;
    case 'MaterialIcons':
      return <MaterialIcons color={color} size={size} name={icon.name} style={style} />;
    default:
      return null;
  }
}
