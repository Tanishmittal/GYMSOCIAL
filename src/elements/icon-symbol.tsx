import Feather from '@expo/vector-icons/Feather';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

// Define the mapping structure to support multiple icon families
type IconMappingItem =
  | { family: 'MaterialIcons'; name: ComponentProps<typeof MaterialIcons>['name'] }
  | { family: 'FontAwesome6'; name: ComponentProps<typeof FontAwesome6>['name'] }
  | { family: 'Ionicons'; name: ComponentProps<typeof Ionicons>['name'] }
  | { family: 'Feather'; name: ComponentProps<typeof Feather>['name'] };

export type IconSymbolName = keyof typeof MAPPING;

const MAPPING = {
  'house.fill': { family: 'Ionicons', name: 'home-outline' },
  'paperplane.fill': { family: 'Ionicons', name: 'paper-plane-outline' },
  'chevron.left.forwardslash.chevron.right': { family: 'Ionicons', name: 'code-slash' },
  'chevron.right': { family: 'Ionicons', name: 'chevron-forward' },
  'chevron.left': { family: 'Ionicons', name: 'chevron-back' },
  'plus.fill': { family: 'Ionicons', name: 'add' },
  'plus.app': { family: 'Feather', name: 'plus-square' },
  'plus.square': { family: 'Feather', name: 'plus-square' },
  'trophy.fill': { family: 'Ionicons', name: 'trophy-outline' },
  'search': { family: 'Ionicons', name: 'search-outline' },
  'bell.fill': { family: 'Ionicons', name: 'notifications-outline' },
  'dumbbell.fill': { family: 'Ionicons', name: 'barbell-outline' },
  'plus.circle.fill': { family: 'Ionicons', name: 'add-circle-outline' },
  'chart.bar.fill': { family: 'Ionicons', name: 'bar-chart-outline' },
  'heart.fill': { family: 'Ionicons', name: 'heart' },
  'bubble.left.fill': { family: 'Ionicons', name: 'chatbubble-outline' },
  'arrowshape.turn.up.right.fill': { family: 'Ionicons', name: 'paper-plane-outline' },
  'bookmark.fill': { family: 'Ionicons', name: 'bookmark' },
  'bookmark': { family: 'Ionicons', name: 'bookmark-outline' },
  'ellipsis': { family: 'Ionicons', name: 'ellipsis-horizontal' },
  'person.fill': { family: 'Ionicons', name: 'person-outline' },
  'hand.raised.fill': { family: 'Ionicons', name: 'hand-left-outline' },
  'message.fill': { family: 'Ionicons', name: 'chatbubble-outline' },
  'share.fill': { family: 'Ionicons', name: 'paper-plane-outline' },
  'checkmark.seal.fill': { family: 'Ionicons', name: 'checkmark-circle' },
  'bolt.fill': { family: 'Ionicons', name: 'flash-outline' },
  'ruler.fill': { family: 'MaterialIcons', name: 'straighten' },
  'menu': { family: 'Ionicons', name: 'menu-outline' },
  'xmark': { family: 'Ionicons', name: 'close' },
  'magnifyingglass': { family: 'Ionicons', name: 'search-outline' },
  'compass.fill': { family: 'Ionicons', name: 'compass-outline' },
  'hot-tub': { family: 'MaterialIcons', name: 'hot-tub' },
  'local-bar': { family: 'MaterialIcons', name: 'local-bar' },
  'shower': { family: 'MaterialIcons', name: 'shower' },
  'wifi': { family: 'Ionicons', name: 'wifi-outline' },
  'pool': { family: 'MaterialIcons', name: 'pool' },
  'fitness-center': { family: 'Ionicons', name: 'barbell-outline' },
  'star': { family: 'Ionicons', name: 'star-outline' },
  'star.fill': { family: 'Ionicons', name: 'star' },
  'chevron.down': { family: 'Ionicons', name: 'chevron-down' },
  'chevron.up': { family: 'Ionicons', name: 'chevron-up' },
  'heart': { family: 'Ionicons', name: 'heart-outline' },
  'square.and.arrow.up': { family: 'Ionicons', name: 'share-outline' },
  'sun.max.fill': { family: 'Ionicons', name: 'sunny-outline' },
  'star.square.fill': { family: 'Ionicons', name: 'star' },
  'shield.fill': { family: 'Ionicons', name: 'shield-outline' },
  'person.badge.plus': { family: 'Ionicons', name: 'person-add-outline' },
  'square.grid.3x3.fill': { family: 'Ionicons', name: 'grid-outline' },
  'play.circle.fill': { family: 'Ionicons', name: 'play-circle-outline' },
  'square.fill.on.square.fill': { family: 'Ionicons', name: 'copy-outline' },
  'play.fill': { family: 'Ionicons', name: 'play' },
  'mappin.and.ellipse': { family: 'Ionicons', name: 'location-outline' },
  'plus': { family: 'Ionicons', name: 'add' },
  'medal.fill': { family: 'Ionicons', name: 'medal-outline' },
  'timer': { family: 'Ionicons', name: 'timer-outline' },
  'checkmark': { family: 'Ionicons', name: 'checkmark' },
  'pause.fill': { family: 'Ionicons', name: 'pause' },
  'gearshape': { family: 'Ionicons', name: 'settings-outline' },
  'drop.fill': { family: 'Ionicons', name: 'water-outline' },
  'calendar': { family: 'Ionicons', name: 'calendar-outline' },
  'chart.line.uptrend.xyaxis': { family: 'Ionicons', name: 'trending-up-outline' },
  'barbell.fill': { family: 'Ionicons', name: 'barbell-outline' },
  'scalemass.fill': { family: 'MaterialIcons', name: 'straighten' },
  'figure.arms.open': { family: 'MaterialIcons', name: 'accessibility' },
  'clock.fill': { family: 'Ionicons', name: 'time-outline' },
  'icloud.and.arrow.up.fill': { family: 'Ionicons', name: 'cloud-upload-outline' },
  'camera.fill': { family: 'Ionicons', name: 'camera-outline' },
  'square.and.pencil': { family: 'Ionicons', name: 'create-outline' },
  'doc.on.doc.fill': { family: 'Ionicons', name: 'copy-outline' },
  'phone.fill': { family: 'Ionicons', name: 'call-outline' },
  'chatbubble.2.fill': { family: 'Ionicons', name: 'chatbubbles-outline' },
  'chatbubble': { family: 'Ionicons', name: 'chatbubble-outline' },
  'minus': { family: 'Ionicons', name: 'remove' },
  'figure.run': { family: 'Ionicons', name: 'walk-outline' },
  'person.2.fill': { family: 'Ionicons', name: 'people-outline' },
  'checkmark.circle.fill': { family: 'Ionicons', name: 'checkmark-circle' },
  'building.2.fill': { family: 'Ionicons', name: 'business-outline' },
  'square.grid.2x2.fill': { family: 'Ionicons', name: 'grid-outline' },
  'bag.fill': { family: 'Ionicons', name: 'bag-handle-outline' },
  'book.fill': { family: 'Ionicons', name: 'book-outline' },
  'pencil': { family: 'Ionicons', name: 'pencil-outline' },
  'trash': { family: 'Ionicons', name: 'trash-outline' },
  'photo': { family: 'Ionicons', name: 'image-outline' },
  'person.3.fill': { family: 'Ionicons', name: 'people-outline' },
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
  'eye': { family: 'MaterialIcons', name: 'visibility' },
  'eye.slash': { family: 'MaterialIcons', name: 'visibility-off' },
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
    case 'Ionicons':
      return <Ionicons color={color} size={size} name={icon.name} style={style} />;
    case 'Feather':
      return <Feather color={color} size={size} name={icon.name} style={style} />;
    case 'FontAwesome6':
      return <FontAwesome6 color={color} size={size} name={icon.name} style={style} />;
    case 'MaterialIcons':
      return <MaterialIcons color={color} size={size} name={icon.name} style={style} />;
    default:
      return null;
  }
}
