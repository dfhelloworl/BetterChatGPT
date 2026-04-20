import { v4 as uuidv4 } from 'uuid';

import {
  Folder,
  FolderCollection,
  LocalStorageInterfaceV0ToV1,
  LocalStorageInterfaceV1ToV2,
  LocalStorageInterfaceV2ToV3,
  LocalStorageInterfaceV3ToV4,
  LocalStorageInterfaceV4ToV5,
  LocalStorageInterfaceV5ToV6,
  LocalStorageInterfaceV6ToV7,
  LocalStorageInterfaceV7oV8,
  TagCollection,
  Tag,
  UNCATEGORIZED_TAG_ID,
} from '@type/chat';
import {
  _defaultChatConfig,
  defaultModel,
  defaultUserMaxToken,
} from '@constants/chat';
import { officialAPIEndpoint } from '@constants/auth';
import defaultPrompts from '@constants/prompt';
import { defaultTagColors, tagColorPalette } from '@constants/color';

export const migrateV0 = (persistedState: LocalStorageInterfaceV0ToV1) => {
  persistedState.chats.forEach((chat) => {
    chat.titleSet = false;
    if (!chat.config) chat.config = { ..._defaultChatConfig };
  });
};

export const migrateV1 = (persistedState: LocalStorageInterfaceV1ToV2) => {
  if (persistedState.apiFree) {
    persistedState.apiEndpoint = persistedState.apiFreeEndpoint;
  } else {
    persistedState.apiEndpoint = officialAPIEndpoint;
  }
};

export const migrateV2 = (persistedState: LocalStorageInterfaceV2ToV3) => {
  persistedState.chats.forEach((chat) => {
    chat.config = {
      ...chat.config,
      top_p: _defaultChatConfig.top_p,
      frequency_penalty: _defaultChatConfig.frequency_penalty,
    };
  });
  persistedState.autoTitle = false;
};

export const migrateV3 = (persistedState: LocalStorageInterfaceV3ToV4) => {
  persistedState.prompts = defaultPrompts;
};

export const migrateV4 = (persistedState: LocalStorageInterfaceV4ToV5) => {
  persistedState.chats.forEach((chat) => {
    chat.config = {
      ...chat.config,
      model: defaultModel,
    };
  });
};

export const migrateV5 = (persistedState: LocalStorageInterfaceV5ToV6) => {
  persistedState.chats.forEach((chat) => {
    chat.config = {
      ...chat.config,
      max_tokens: defaultUserMaxToken,
    };
  });
};

export const migrateV6 = (persistedState: LocalStorageInterfaceV6ToV7) => {
  if (
    persistedState.apiEndpoint ===
    'https://sharegpt.churchless.tech/share/v1/chat'
  ) {
    persistedState.apiEndpoint = 'https://chatgpt-api.shn.hk/v1/';
  }
  if (!persistedState.apiKey || persistedState.apiKey.length === 0)
    persistedState.apiKey = '';
};

export const migrateV7 = (persistedState: LocalStorageInterfaceV7oV8) => {
  let folders: FolderCollection = {};
  const folderNameToIdMap: Record<string, string> = {};

  // convert foldersExpanded and foldersName to folders
  persistedState.foldersName.forEach((name, index) => {
    const id = uuidv4();
    const folder: Folder = {
      id,
      name,
      expanded: persistedState.foldersExpanded[index],
      order: index,
    };

    folders = { [id]: folder, ...folders };
    folderNameToIdMap[name] = id;
  });
  persistedState.folders = folders;

  // change the chat.folder from name to id
  persistedState.chats.forEach((chat) => {
    if (chat.folder) chat.folder = folderNameToIdMap[chat.folder];
    chat.id = uuidv4();
  });
};

interface OldChatInterface {
  id: string;
  title: string;
  folder?: string;
  tag?: string;
  messages: unknown[];
  config: unknown;
  titleSet: boolean;
}

export const migrateV8 = (persistedState: Record<string, unknown>) => {
  const tags: TagCollection = {
    [UNCATEGORIZED_TAG_ID]: {
      id: UNCATEGORIZED_TAG_ID,
      name: '未分类',
      color: '#6b7280',
      order: 0,
      isDefault: true,
    },
  };

  const tagNameToIdMap: Record<string, string> = {};
  let tagOrder = 1;

  const defaultTagNames = ['work', 'study', 'other'];
  defaultTagNames.forEach((tagName) => {
    const id = uuidv4();
    const color = defaultTagColors[tagName] || '#6b7280';
    const displayName = tagName === 'work' ? '工作' : tagName === 'study' ? '学习' : '其他';
    tags[id] = {
      id,
      name: displayName,
      color,
      order: tagOrder++,
    };
    tagNameToIdMap[tagName] = id;
  });

  const chats = persistedState.chats;
  if (chats && Array.isArray(chats)) {
    const usedColors = new Set(Object.values(tags).map((t) => t.color));
    chats.forEach((chat) => {
      if (chat && typeof chat === 'object' && 'tag' in chat && typeof chat.tag === 'string') {
        const tagValue = chat.tag as string;
        if (!defaultTagNames.includes(tagValue)) {
          if (!tagNameToIdMap[tagValue]) {
            const id = uuidv4();
            let color = '';
            for (const c of tagColorPalette) {
              if (!usedColors.has(c)) {
                color = c;
                usedColors.add(c);
                break;
              }
            }
            if (!color) {
              color = tagColorPalette[Math.floor(Math.random() * tagColorPalette.length)];
            }
            tags[id] = {
              id,
              name: tagValue,
              color,
              order: tagOrder++,
            };
            tagNameToIdMap[tagValue] = id;
          }
        }
      }
    });

    chats.forEach((chat) => {
      if (chat && typeof chat === 'object') {
        const chatRecord = chat as Record<string, unknown>;
        const hasTag = 'tag' in chatRecord && typeof chatRecord.tag === 'string';
        if (hasTag) {
          const tagValue = chatRecord.tag as string;
          const tagId = tagNameToIdMap[tagValue];
          if (tagId) {
            chatRecord.tagId = tagId;
          } else {
            chatRecord.tagId = UNCATEGORIZED_TAG_ID;
          }
        } else {
          chatRecord.tagId = UNCATEGORIZED_TAG_ID;
        }
        delete chatRecord.tag;
      }
    });
  }

  persistedState.tags = tags;
};
