import { defaultTagColors, tagColorPalette } from '@constants/color';
import { ChatTag } from '@type/chat';

const hashString = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
};

export const getTagColor = (tag?: ChatTag): string => {
  if (!tag) return '#6b7280';

  if (defaultTagColors[tag]) {
    return defaultTagColors[tag];
  }

  const hash = hashString(tag);
  const index = hash % tagColorPalette.length;
  return tagColorPalette[index];
};

export const getTagTextColor = (backgroundColor: string): string => {
  const hex = backgroundColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? '#111827' : '#ffffff';
};
