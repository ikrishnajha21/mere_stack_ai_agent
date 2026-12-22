import { Memory, MemoryCategory } from '../types';
import { apiRequest } from './apiClient';
import { readStorage, writeStorage } from './storage';

const UI_METADATA_KEY = 'darkyn_memory_vault_ui_metadata_v1';

export type BackendMemoryCategory = 'personal' | 'preference' | 'learning' | 'project' | 'other';

interface BackendMemory {
  _id: string;
  content: string;
  category: BackendMemoryCategory;
  createdAt: string;
  updatedAt: string;
}

interface MemoryMetadata {
  tags: string[];
  pinned: boolean;
}

const EMPTY_METADATA: MemoryMetadata = { tags: [], pinned: false };

export const MEMORY_CATEGORIES: MemoryCategory[] = [
  'Personal Preferences',
  'Learning & Education',
  'Projects',
  'Important Notes',
  'Frequently Used Information',
  'Conversation Insights',
];

export function toBackendCategory(category: MemoryCategory): BackendMemoryCategory {
  switch (category) {
    case 'Personal Preferences':
      return 'preference';
    case 'Learning & Education':
      return 'learning';
    case 'Projects':
      return 'project';
    default:
      return 'other';
  }
}

export function fromBackendCategory(category: BackendMemoryCategory): MemoryCategory {
  switch (category) {
    case 'personal':
    case 'preference':
      return 'Personal Preferences';
    case 'learning':
      return 'Learning & Education';
    case 'project':
      return 'Projects';
    default:
      return 'Important Notes';
  }
}

function isBackendCategory(value: unknown): value is BackendMemoryCategory {
  return (
    value === 'personal' ||
    value === 'preference' ||
    value === 'learning' ||
    value === 'project' ||
    value === 'other'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBackendMemory(value: unknown): value is BackendMemory {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.content === 'string' &&
    isBackendCategory(value.category) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

function getMetadata(): Record<string, MemoryMetadata> {
  return readStorage<Record<string, MemoryMetadata>>(UI_METADATA_KEY, {});
}

function saveMetadata(id: string, metadata: MemoryMetadata): void {
  writeStorage(UI_METADATA_KEY, { ...getMetadata(), [id]: metadata });
}

function mapMemory(record: BackendMemory): Memory {
  if (
    typeof record._id !== 'string' ||
    typeof record.content !== 'string' ||
    !isBackendCategory(record.category) ||
    typeof record.createdAt !== 'string' ||
    typeof record.updatedAt !== 'string'
  ) {
    throw new Error('The backend returned an invalid memory.');
  }

  const [storedTitle, ...storedDescription] = record.content.split('\n\n');
  const isStructuredContent = storedDescription.length > 0;
  const metadata = getMetadata()[record._id] || EMPTY_METADATA;
  return {
    id: record._id,
    title: isStructuredContent ? storedTitle : record.content.slice(0, 64),
    description: isStructuredContent ? storedDescription.join('\n\n') : record.content,
    category: fromBackendCategory(record.category),
    createdAt: record.createdAt.slice(0, 10),
    updatedAt: record.updatedAt.slice(0, 10),
    tags: metadata.tags,
    pinned: metadata.pinned,
  };
}

function toBackendContent(title: string, description: string): string {
  return `${title.trim()}\n\n${description.trim()}`;
}

export const memoryService = {
  async listMemories(): Promise<Memory[]> {
    const response = await apiRequest<{ success: boolean; memories: BackendMemory[] }>('/memories');
    if (response.success !== true || !Array.isArray(response.memories)) {
      throw new Error('The backend returned an invalid memory list.');
    }
    if (!response.memories.every(isBackendMemory)) {
      throw new Error('The backend returned invalid memory records.');
    }
    return response.memories.map((memory) => mapMemory(memory));
  },

  async createMemory(input: Omit<Memory, 'id' | 'createdAt' | 'updatedAt'>): Promise<Memory> {
    const response = await apiRequest<{ success: boolean; memory: BackendMemory }>('/memories', {
      method: 'POST',
      body: JSON.stringify({
        content: toBackendContent(input.title, input.description),
        category: toBackendCategory(input.category),
        sourceConversationId: null,
      }),
    });
    if (response.success !== true || !isBackendMemory(response.memory)) {
      throw new Error('The backend could not create this memory.');
    }
    const memory = mapMemory(response.memory);
    saveMetadata(memory.id, { tags: input.tags, pinned: input.pinned });
    return { ...memory, tags: input.tags, pinned: input.pinned };
  },

  async updateMemory(
    id: string,
    patch: Pick<Memory, 'title' | 'description' | 'category' | 'tags' | 'pinned'>
  ): Promise<Memory> {
    const response = await apiRequest<{ success: boolean; memory: BackendMemory }>(
      `/memories/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          content: toBackendContent(patch.title, patch.description),
          category: toBackendCategory(patch.category),
        }),
      }
    );
    if (response.success !== true || !isBackendMemory(response.memory)) {
      throw new Error('The backend could not update this memory.');
    }
    saveMetadata(id, { tags: patch.tags, pinned: patch.pinned });
    return { ...mapMemory(response.memory), tags: patch.tags, pinned: patch.pinned };
  },

  async deleteMemory(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean }>(
      `/memories/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (response.success !== true) {
      throw new Error('The backend could not delete this memory.');
    }
    const metadata = getMetadata();
    delete metadata[id];
    writeStorage(UI_METADATA_KEY, metadata);
  },

  togglePin(memory: Memory): Memory {
    const updated = { ...memory, pinned: !memory.pinned };
    saveMetadata(memory.id, { tags: updated.tags, pinned: updated.pinned });
    return updated;
  },
};
