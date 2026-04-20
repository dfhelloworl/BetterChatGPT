import { v4 as uuidv4 } from 'uuid';
import { StoreSlice } from './store';
import { ChatInterface, FolderCollection, MessageInterface, Tag, TagCollection, UNCATEGORIZED_TAG_ID } from '@type/chat';
import { defaultTagColors, tagColorPalette } from '@constants/color';

export interface ChatSlice {
  messages: MessageInterface[];
  chats?: ChatInterface[];
  currentChatIndex: number;
  generating: boolean;
  error: string;
  folders: FolderCollection;
  tags: TagCollection;
  setMessages: (messages: MessageInterface[]) => void;
  setChats: (chats: ChatInterface[]) => void;
  setCurrentChatIndex: (currentChatIndex: number) => void;
  setGenerating: (generating: boolean) => void;
  setError: (error: string) => void;
  setFolders: (folders: FolderCollection) => void;
  setTags: (tags: TagCollection) => void;
  addTag: (name: string, color?: string) => string;
  updateTag: (tagId: string, updates: Partial<Tag>) => void;
  deleteTag: (tagId: string) => void;
  setChatTag: (chatIndex: number, tagId: string | undefined) => void;
}

export const getDefaultTags = (): TagCollection => {
  return {
    [UNCATEGORIZED_TAG_ID]: {
      id: UNCATEGORIZED_TAG_ID,
      name: '未分类',
      color: '#6b7280',
      order: 0,
      isDefault: true,
    },
  };
};

export const createChatSlice: StoreSlice<ChatSlice> = (set, get) => ({
  messages: [],
  currentChatIndex: -1,
  generating: false,
  error: '',
  folders: {},
  tags: getDefaultTags(),
  setMessages: (messages: MessageInterface[]) => {
    set((prev: ChatSlice) => ({
      ...prev,
      messages: messages,
    }));
  },
  setChats: (chats: ChatInterface[]) => {
    set((prev: ChatSlice) => ({
      ...prev,
      chats: chats,
    }));
  },
  setCurrentChatIndex: (currentChatIndex: number) => {
    set((prev: ChatSlice) => ({
      ...prev,
      currentChatIndex: currentChatIndex,
    }));
  },
  setGenerating: (generating: boolean) => {
    set((prev: ChatSlice) => ({
      ...prev,
      generating: generating,
    }));
  },
  setError: (error: string) => {
    set((prev: ChatSlice) => ({
      ...prev,
      error: error,
    }));
  },
  setFolders: (folders: FolderCollection) => {
    set((prev: ChatSlice) => ({
      ...prev,
      folders: folders,
    }));
  },
  setTags: (tags: TagCollection) => {
    set((prev: ChatSlice) => ({
      ...prev,
      tags: tags,
    }));
  },
  addTag: (name: string, color?: string): string => {
    const id = uuidv4();
    const currentTags = get().tags;
    const maxOrder = Math.max(0, ...Object.values(currentTags).map((t) => t.order)) + 1;
    const usedColors = Object.values(currentTags).map((t) => t.color);
    let tagColor = color || '';
    if (!tagColor) {
      for (const c of tagColorPalette) {
        if (!usedColors.includes(c)) {
          tagColor = c;
          break;
        }
      }
      if (!tagColor) {
        tagColor = tagColorPalette[Math.floor(Math.random() * tagColorPalette.length)];
      }
    }
    const newTag: Tag = {
      id,
      name,
      color: tagColor,
      order: maxOrder,
    };
    set((prev: ChatSlice) => ({
      ...prev,
      tags: {
        ...prev.tags,
        [id]: newTag,
      },
    }));
    return id;
  },
  updateTag: (tagId: string, updates: Partial<Tag>) => {
    if (tagId === UNCATEGORIZED_TAG_ID && updates.isDefault !== undefined) {
      return;
    }
    set((prev: ChatSlice) => ({
      ...prev,
      tags: {
        ...prev.tags,
        [tagId]: {
          ...prev.tags[tagId],
          ...updates,
        },
      },
    }));
  },
  deleteTag: (tagId: string) => {
    if (tagId === UNCATEGORIZED_TAG_ID) {
      return;
    }
    const { chats, tags } = get();
    const newTags = { ...tags };
    delete newTags[tagId];

    let updatedChats = chats;
    if (chats) {
      updatedChats = chats.map((chat) => {
        if (chat.tagId === tagId) {
          return { ...chat, tagId: UNCATEGORIZED_TAG_ID };
        }
        return chat;
      });
    }

    set((prev: ChatSlice) => ({
      ...prev,
      tags: newTags,
      chats: updatedChats,
    }));
  },
  setChatTag: (chatIndex: number, tagId: string | undefined) => {
    const { chats } = get();
    if (chats) {
      const updatedChats: ChatInterface[] = JSON.parse(JSON.stringify(chats));
      if (tagId) {
        updatedChats[chatIndex].tagId = tagId;
      } else {
        updatedChats[chatIndex].tagId = UNCATEGORIZED_TAG_ID;
      }
      set((prev: ChatSlice) => ({
        ...prev,
        chats: updatedChats,
      }));
    }
  },
});
