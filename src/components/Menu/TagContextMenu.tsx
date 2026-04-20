import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '@store/store';
import { Tag, UNCATEGORIZED_TAG_ID } from '@type/chat';
import TickIcon from '@icon/TickIcon';
import PlusIcon from '@icon/PlusIcon';
import CrossIcon from '@icon/CrossIcon';
import useHideOnOutsideClick from '@hooks/useHideOnOutsideClick';
import { getTagTextColor } from '@utils/tag';

interface TagContextMenuProps {
  chatIndex: number;
  position: { x: number; y: number };
  onClose: () => void;
  onManageTags?: () => void;
}

const TagContextMenu: React.FC<TagContextMenuProps> = ({
  chatIndex,
  position,
  onClose,
  onManageTags,
}) => {
  const { t } = useTranslation();
  const chats = useStore((state) => state.chats);
  const tags = useStore((state) => state.tags);
  const setChatTag = useStore((state) => state.setChatTag);
  const addTag = useStore((state) => state.addTag);

  const [customTag, setCustomTag] = useState<string>('');
  const [showCustomInput, setShowCustomInput, inputRef] = useHideOnOutsideClick();
  const inputFieldRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentTagId = chats?.[chatIndex]?.tagId || UNCATEGORIZED_TAG_ID;

  const sortedTags = Object.values(tags).sort((a, b) => a.order - b.order);

  const handleSelectTag = (tagId: string) => {
    setChatTag(chatIndex, tagId);
    onClose();
  };

  const handleCustomTag = () => {
    if (customTag.trim()) {
      const newTagId = addTag(customTag.trim());
      setChatTag(chatIndex, newTagId);
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCustomTag();
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    if (showCustomInput && inputFieldRef.current) {
      inputFieldRef.current.focus();
    }
  }, [showCustomInput]);

  const renderTagOption = (tag: Tag) => {
    const isSelected = currentTagId === tag.id;
    const textColor = getTagTextColor(tag.color);

    return (
      <button
        key={tag.id}
        className={`w-full flex items-center justify-between px-3 py-2 text-sm text-gray-100 hover:bg-gray-800 rounded transition-colors ${
          isSelected ? 'bg-gray-800' : ''
        }`}
        onClick={() => handleSelectTag(tag.id)}
      >
        <span className='flex items-center gap-2'>
          <span
            className='h-3 w-3 rounded-full flex-shrink-0'
            style={{ backgroundColor: tag.color }}
          />
          <span>{tag.name}</span>
        </span>
        {isSelected && <TickIcon className='h-4 w-4 text-green-500' />}
      </button>
    );
  };

  return (
    <div
      ref={menuRef}
      className='fixed z-[1000] bg-gray-900 border border-gray-700 rounded-lg shadow-xl min-w-[160px]'
      style={{
        left: position.x,
        top: position.y,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className='p-2 text-xs text-gray-400 border-b border-gray-700 px-3'>
        {t('setTag')}
      </div>
      <div className='p-1'>
        {sortedTags.map((tag) => renderTagOption(tag))}

        <div className='border-t border-gray-700 my-1' />

        <div ref={inputRef} className='relative'>
          <button
            className='w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-100 hover:bg-gray-800 rounded transition-colors'
            onClick={() => setShowCustomInput(true)}
          >
            <PlusIcon className='h-4 w-4' />
            <span>{t('customTag')}</span>
          </button>

          {showCustomInput && (
            <div className='absolute left-0 top-full mt-1 w-full bg-gray-800 border border-gray-700 rounded-lg p-2 z-10'>
              <div className='flex items-center gap-1'>
                <input
                  ref={inputFieldRef}
                  type='text'
                  className='flex-1 min-w-0 bg-gray-900 border border-gray-700 rounded px-2 py-1 text-sm text-gray-100 focus:outline-none focus:border-gray-500'
                  placeholder={t('enterTagName') as string}
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <button
                  className='p-1 hover:bg-gray-700 rounded text-green-500'
                  onClick={handleCustomTag}
                  aria-label='confirm'
                >
                  <TickIcon className='h-4 w-4' />
                </button>
                <button
                  className='p-1 hover:bg-gray-700 rounded text-gray-400'
                  onClick={() => {
                    setShowCustomInput(false);
                    setCustomTag('');
                  }}
                  aria-label='cancel'
                >
                  <div className='h-4 w-4'>
                    <CrossIcon />
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TagContextMenu;
