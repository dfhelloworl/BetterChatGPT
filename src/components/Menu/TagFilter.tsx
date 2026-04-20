import React from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '@store/store';
import { ChatTag } from '@type/chat';
import { getTagColor, getTagTextColor } from '@utils/tag';

const defaultTags: ChatTag[] = ['work', 'study', 'other'];

const getTagDisplayName = (tag: ChatTag | undefined, t: (key: string) => string): string => {
  if (!tag) return t('allTags');
  switch (tag) {
    case 'work':
      return t('tagWork');
    case 'study':
      return t('tagStudy');
    case 'other':
      return t('tagOther');
    default:
      return tag;
  }
};

interface TagFilterProps {
  selectedTag: ChatTag | undefined;
  onSelectTag: (tag: ChatTag | undefined) => void;
}

const TagFilter: React.FC<TagFilterProps> = ({ selectedTag, onSelectTag }) => {
  const { t } = useTranslation();
  const chats = useStore((state) => state.chats);

  const getAllTags = (): ChatTag[] => {
    const tags = new Set<ChatTag>(defaultTags);
    if (chats) {
      chats.forEach((chat) => {
        if (chat.tag && !defaultTags.includes(chat.tag)) {
          tags.add(chat.tag);
        }
      });
    }
    return Array.from(tags);
  };

  const tags = getAllTags();

  const getChipStyle = (tag?: ChatTag | null) => {
    if (tag === undefined || tag === null) {
      return undefined;
    }
    const bgColor = getTagColor(tag);
    const textColor = getTagTextColor(bgColor);
    return {
      backgroundColor: bgColor,
      color: textColor,
    };
  };

  const isSelected = (tag?: ChatTag | null) => {
    if (tag === undefined) {
      return selectedTag === undefined;
    }
    if (tag === null) {
      return selectedTag === null;
    }
    return selectedTag === tag;
  };

  return (
    <div className='flex flex-wrap gap-1.5 p-2 border-b border-white/20'>
      <button
        className={`px-2.5 py-1 text-xs rounded-full transition-all ${
          isSelected(undefined)
            ? 'bg-teal-600 text-white ring-2 ring-teal-400 ring-offset-1 ring-offset-gray-900'
            : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
        }`}
        onClick={() => onSelectTag(undefined)}
      >
        {t('allTags')}
      </button>
      {tags.map((tag) => {
        const chipStyle = getChipStyle(tag);
        const selected = isSelected(tag);
        return (
          <button
            key={tag}
            className={`px-2.5 py-1 text-xs rounded-full transition-all ${
              selected ? 'ring-2 ring-offset-1 ring-offset-gray-900' : ''
            }`}
            style={
              chipStyle
                ? {
                    ...chipStyle,
                    '--tw-ring-color': selected ? chipStyle.backgroundColor : undefined,
                    opacity: selected ? 1 : 0.85,
                  } as React.CSSProperties
                : {}
            }
            onClick={() => onSelectTag(tag)}
          >
            {getTagDisplayName(tag, t)}
          </button>
        );
      })}
      <button
        className={`px-2.5 py-1 text-xs rounded-full transition-all ${
          isSelected(null)
            ? 'bg-gray-600 text-white ring-2 ring-gray-400 ring-offset-1 ring-offset-gray-900'
            : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
        }`}
        onClick={() => onSelectTag(null as unknown as undefined)}
      >
        {t('noTag')}
      </button>
    </div>
  );
};

export default TagFilter;
