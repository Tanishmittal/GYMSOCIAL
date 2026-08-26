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

export type IconSymbolName = keyof typeof MAPPING;

const MAPPING = {
  'house.fill': { family: 'MaterialIcons', name: 'home' },
  'paperplane.fill': { family: 'FontAwesome6', name: 'paper-plane' },
  'chevron.left.forwardslash.chevron.right': { family: 'MaterialIcons', name: 'code' },
  'chevron.right': { family: 'MaterialIcons', name: 'chevron-right' },
  'chevron.left': { family: 'MaterialIcons', name: 'chevron-left' },
  'plus.fill': { family: 'FontAwesome6', name: 'plus-square' },
  'trophy.fill': { family: 'FontAwesome6', name: 'trophy' },
  'search': { family: 'MaterialIcons', name: 'search' },
  'bell.fill': { family: 'MaterialIcons', name: 'notifications-none' },
  'dumbbell.fill': { family: 'MaterialIcons', name: 'fitness-center' },
  'plus.circle.fill': { family: 'MaterialIcons', name: 'add-circle' },
  'chart.bar.fill': { family: 'MaterialIcons', name: 'bar-chart' },
  'heart.fill': { family: 'MaterialIcons', name: 'favorite' },
  'bubble.left.fill': { family: 'MaterialIcons', name: 'chat-bubble' },
  'arrowshape.turn.up.right.fill': { family: 'MaterialIcons', name: 'share' },
  'bookmark.fill': { family: 'MaterialIcons', name: 'bookmark' },
  'bookmark': { family: 'MaterialIcons', name: 'bookmark-border' },
  'ellipsis': { family: 'MaterialIcons', name: 'more-horiz' },
  'person.fill': { family: 'MaterialIcons', name: 'person' },
  'hand.raised.fill': { family: 'MaterialIcons', name: 'front-hand' },
  'message.fill': { family: 'MaterialIcons', name: 'chat-bubble-outline' },
  'share.fill': { family: 'MaterialIcons', name: 'share' },
  'checkmark.seal.fill': { family: 'MaterialIcons', name: 'verified' },
  'bolt.fill': { family: 'MaterialIcons', name: 'flash-on' },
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
  'star': { family: 'MaterialIcons', name: 'star-border' },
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
  'gearshape': { family: 'MaterialIcons', name: 'settings' },
  'drop.fill': { family: 'MaterialIcons', name: 'opacity' },
  'calendar': { family: 'MaterialIcons', name: 'calendar-today' },
  'chart.line.uptrend.xyaxis': { family: 'MaterialIcons', name: 'trending-up' },
  'barbell.fill': { family: 'MaterialIcons', name: 'fitness-center' },
  'scalemass.fill': { family: 'MaterialIcons', name: 'straighten' },
  'figure.arms.open': { family: 'MaterialIcons', name: 'accessibility' },
  'clock.fill': { family: 'MaterialIcons', name: 'access-time' },
  'icloud.and.arrow.up.fill': { family: 'MaterialIcons', name: 'cloud-upload' },
  'camera.fill': { family: 'MaterialIcons', name: 'camera-alt' },
  'square.and.pencil': { family: 'MaterialIcons', name: 'edit' },
  'doc.on.doc.fill': { family: 'MaterialIcons', name: 'content-copy' },
  'phone.fill': { family: 'MaterialIcons', name: 'phone' },
  'chatbubble.2.fill': { family: 'MaterialIcons', name: 'chat' },
  'chatbubble': { family: 'MaterialIcons', name: 'chat-bubble-outline' },
  'minus': { family: 'MaterialIcons', name: 'remove' },
  'figure.run': { family: 'MaterialIcons', name: 'directions-run' },
  'person.2.fill': { family: 'MaterialIcons', name: 'group' },
  'checkmark.circle.fill': { family: 'MaterialIcons', name: 'check-circle' },
  'building.2.fill': { family: 'MaterialIcons', name: 'business' },
  'square.grid.2x2.fill': { family: 'MaterialIcons', name: 'grid-view' },
  'bag.fill': { family: 'MaterialIcons', name: 'shopping-bag' },
  'book.fill': { family: 'MaterialIcons', name: 'menu-book' },
  'pencil': { family: 'MaterialIcons', name: 'edit' },
  'trash': { family: 'MaterialIcons', name: 'delete' },
  'photo': { family: 'MaterialIcons', name: 'photo' },
  'person.3.fill': { family: 'MaterialIcons', name: 'groups' },
  'creditcard.fill': { family: 'MaterialIcons', name: 'credit-card' },
  'envelope.fill': { family: 'MaterialIcons', name: 'mail' },
  'globe': { family: 'MaterialIcons', name: 'public' },
  'link': { family: 'MaterialIcons', name: 'link' },
  'person.badge.minus': { family: 'MaterialIcons', name: 'person-remove' },
  'speaker.slash.fill': { family: 'MaterialIcons', name: 'volume-off' },
  'flag.fill': { family: 'MaterialIcons', name: 'flag' },
  'trash.fill': { family: 'MaterialIcons', name: 'delete' },
  'clock': { family: 'MaterialIcons', name: 'access-time' },
  'photo.on.rectangle': { family: 'MaterialIcons', name: 'photo-library' },
  'square.stack.3d.up.slash': { family: 'MaterialIcons', name: 'layers-clear' },
  'building.2': { family: 'MaterialIcons', name: 'business' },
  'camera.shutter.button.fill': { family: 'MaterialIcons', name: 'camera' },
  'photo.on.rectangle.angled': { family: 'MaterialIcons', name: 'photo-library' },
  'photo.fill': { family: 'MaterialIcons', name: 'photo' },
  'flame.fill': { family: 'MaterialIcons', name: 'local-fire-department' },
  'location.fill': { family: 'MaterialIcons', name: 'location-on' },
  'leaf.fill': { family: 'MaterialIcons', name: 'eco' },
  'waveform.path.ecg': { family: 'MaterialIcons', name: 'monitor-heart' },
  'xmark.circle.fill': { family: 'MaterialIcons', name: 'cancel' },
  'sparkles': { family: 'MaterialIcons', name: 'auto-awesome' },
  'checkmark.seal': { family: 'MaterialIcons', name: 'verified' },
  'person.fill.viewfinder': { family: 'MaterialIcons', name: 'person-search' },
  'arrow.right': { family: 'MaterialIcons', name: 'arrow-forward' },
  'g.circle.fill': { family: 'FontAwesome6', name: 'google' },
  'apple.logo': { family: 'FontAwesome6', name: 'apple' },
  'fork.knife': { family: 'MaterialIcons', name: 'restaurant' },
  'map': { family: 'MaterialIcons', name: 'map' },
  'map.fill': { family: 'MaterialIcons', name: 'map' },
  'checkmark.circle': { family: 'MaterialIcons', name: 'check-circle-outline' },
  'questionmark.circle.fill': { family: 'MaterialIcons', name: 'help' },
  'list.bullet.rectangle.fill': { family: 'MaterialIcons', name: 'format-list-bulleted' },
  'arrow.clockwise': { family: 'MaterialIcons', name: 'refresh' },
  'tray.fill': { family: 'MaterialIcons', name: 'inbox' },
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
  const icon = MAPPING[name] || MAPPING['dumbbell.fill'];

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
