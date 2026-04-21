import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '@store/store';
import { Tag, UNCATEGORIZED_TAG_ID } from '@type/chat';
import { getTagTextColor } from '@utils/tag';
import { tagColorPalette } from '@constants/color';
import TickIcon from '@icon/TickIcon';
import EditIcon from '@icon/EditIcon';
import CrossIcon from '@icon/CrossIcon';
import DeleteIcon from '@icon/DeleteIcon';
import ColorPaletteIcon from '@icon/ColorPaletteIcon';
import useHideOnOutsideClick from '@hooks/useHideOnOutsideClick';

interface TagFilterProps {
  selectedTagId: string | undefined;
  onSelectTag: (tagId: string | undefined) => void;
}

interface ContextMenuState {
  tagId: string;
  position: { x: number; y: number };
}

interface ColorPickerState {
  tagId: string;
  position: { x: number; y: number };
}

const TagFilter: React.FC<TagFilterProps> = ({ selectedTagId, onSelectTag }) => {
  const { t } = useTranslation();
  const tags = useStore((state) => state.tags);
  const updateTag = useStore((state) => state.updateTag);
  const deleteTag = useStore((state) => state.deleteTag);
  const addTag = useStore((state) => state.addTag);

  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [colorPicker, setColorPicker] = useState<ColorPickerState | null>(null);
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [showNewTagInput, setShowNewTagInput] = useState(false);
  const [newTagName, setNewTagName] = useState('');

  const menuRef = useRef<HTMLDivElement>(null);
  const colorPickerRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const newTagInputRef = useRef<HTMLInputElement>(null);

  const sortedTags = Object.values(tags).sort((a, b) => a.order - b.order);

  const handleContextMenu = (e: React.MouseEvent, tagId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ tagId, position: { x: e.clientX, y: e.clientY } });
    setColorPicker(null);
    setEditingTagId(null);
  };

  const handleCloseContextMenu = () => {
    setContextMenu(null);
    setColorPicker(null);
    setEditingTagId(null);
  };

  const handleOpenColorPicker = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (contextMenu) {
      setColorPicker({
        tagId: contextMenu.tagId,
        position: contextMenu.position,
      });
      setContextMenu(null);
    }
  };

  const handleSelectColor = (color: string) => {
    if (colorPicker) {
      updateTag(colorPicker.tagId, { color });
    }
    setColorPicker(null);
  };

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (contextMenu) {
      const tag = tags[contextMenu.tagId];
      if (tag) {
        setEditingTagId(contextMenu.tagId);
        setEditName(tag.name);
      }
    }
    setContextMenu(null);
  };

  const handleConfirmEdit = () => {
    if (editingTagId && editName.trim()) {
      updateTag(editingTagId, { name: editName.trim() });
    }
    setEditingTagId(null);
    setEditName('');
  };

  const handleCancelEdit = () => {
    setEditingTagId(null);
    setEditName('');
  };

  const handleDeleteTag = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (contextMenu && contextMenu.tagId !== UNCATEGORIZED_TAG_ID) {
      deleteTag(contextMenu.tagId);
    }
    setContextMenu(null);
  };

  const handleAddNewTag = () => {
    if (newTagName.trim()) {
      addTag(newTagName.trim());
    }
    setShowNewTagInput(false);
    setNewTagName('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleConfirmEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  const handleNewTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddNewTag();
    } else if (e.key === 'Escape') {
      setShowNewTagInput(false);
      setNewTagName('');
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
        setColorPicker(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (editingTagId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingTagId]);

  useEffect(() => {
    if (showNewTagInput && newTagInputRef.current) {
      newTagInputRef.current.focus();
    }
  }, [showNewTagInput]);

  const renderTagChip = (tag: Tag) => {
    const isSelected = selectedTagId === tag.id;
    const isEditing = editingTagId === tag.id;
    const textColor = getTagTextColor(tag.color);

    if (isEditing) {
      return (
        <div
          key={tag.id}
          className='flex items-center gap-1 px-2 py-1 text-xs rounded-full bg-gray-800'
          style={{ backgroundColor: tag.color }}
        >
          <input
            ref={editInputRef}
            type='text'
            className='min-w-12 max-w-32 bg-transparent border-none outline-none text-xs'
            style={{ color: textColor }}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            className='p-0.5 hover:bg-white/20 rounded'
            onClick={handleConfirmEdit}
            aria-label='confirm'
          >
            <TickIcon className='h-3 w-3' />
          </button>
          <button
            className='p-0.5 hover:bg-white/20 rounded'
            onClick={handleCancelEdit}
            aria-label='cancel'
          >
            <div className='h-3 w-3'>
              <CrossIcon />
            </div>
          </button>
        </div>
      );
    }

    return (
      <button
        key={tag.id}
        className={`px-2.5 py-1 text-xs rounded-full transition-all relative ${
          isSelected ? 'ring-2 ring-offset-1 ring-offset-gray-900' : 'opacity-90 hover:opacity-100'
        }`}
        style={{
          backgroundColor: tag.color,
          color: textColor,
          '--tw-ring-color': isSelected ? tag.color : undefined,
        } as React.CSSProperties}
        onClick={() => onSelectTag(tag.id)}
        onContextMenu={(e) => handleContextMenu(e, tag.id)}
      >
        {tag.name}
      </button>
    );
  };

  return (
    <>
      <div className='flex flex-wrap gap-1.5 p-2 border-b border-white/20'>
        <button
          className={`px-2.5 py-1 text-xs rounded-full transition-all ${
            selectedTagId === undefined
              ? 'bg-teal-600 text-white ring-2 ring-teal-400 ring-offset-1 ring-offset-gray-900'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
          onClick={() => onSelectTag(undefined)}
        >
          {t('allTags')}
        </button>

        {sortedTags.map((tag) => renderTagChip(tag))}

        {showNewTagInput ? (
          <div className='flex items-center gap-1 px-2 py-1 text-xs rounded-full bg-gray-800'>
            <input
              ref={newTagInputRef}
              type='text'
              className='min-w-12 max-w-32 bg-transparent border-none outline-none text-xs text-gray-100'
              placeholder={t('enterTagName') as string}
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={handleNewTagKeyDown}
            />
            <button
              className='p-0.5 hover:bg-gray-700 rounded text-green-500'
              onClick={handleAddNewTag}
              aria-label='confirm'
            >
              <TickIcon className='h-3 w-3' />
            </button>
            <button
              className='p-0.5 hover:bg-gray-700 rounded text-gray-400'
              onClick={() => {
                setShowNewTagInput(false);
                setNewTagName('');
              }}
              aria-label='cancel'
            >
              <div className='h-3 w-3'>
                <CrossIcon />
              </div>
            </button>
          </div>
        ) : (
          <button
            className='px-2.5 py-1 text-xs rounded-full transition-all bg-gray-800 text-gray-300 hover:bg-gray-700 flex items-center gap-1'
            onClick={() => setShowNewTagInput(true)}
          >
            <span className='text-sm leading-none'>+</span>
            <span>{t('customTag')}</span>
          </button>
        )}
      </div>

      {contextMenu && (
        <div
          ref={menuRef}
          className='fixed z-[1000] bg-gray-900 border border-gray-700 rounded-lg shadow-xl min-w-[140px]'
          style={{
            left: contextMenu.position.x,
            top: contextMenu.position.y,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className='p-1'>
            <button
              className='w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-100 hover:bg-gray-800 rounded transition-colors'
              onClick={handleStartEdit}
            >
              <EditIcon className='h-4 w-4' />
              <span>{t('rename')}</span>
            </button>
            <button
              className='w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-100 hover:bg-gray-800 rounded transition-colors'
              onClick={handleOpenColorPicker}
            >
              <ColorPaletteIcon className='h-4 w-4' />
              <span>{t('changeColor')}</span>
            </button>
            {contextMenu.tagId !== UNCATEGORIZED_TAG_ID && (
              <button
                className='w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-gray-800 rounded transition-colors'
                onClick={handleDeleteTag}
              >
                <DeleteIcon className='h-4 w-4' />
                <span>{t('deleteTag')}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {colorPicker && (
        <div
          ref={colorPickerRef}
          className='fixed z-[1000] bg-gray-900 border border-gray-700 rounded-lg shadow-xl p-2'
          style={{
            left: colorPicker.position.x,
            top: colorPicker.position.y,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className='grid grid-cols-5 gap-1.5'>
            {tagColorPalette.map((color) => (
              <button
                key={color}
                className='h-6 w-6 rounded-full border-2 border-transparent hover:border-gray-400 transition-colors'
                style={{ backgroundColor: color }}
                onClick={() => handleSelectColor(color)}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default TagFilter;
