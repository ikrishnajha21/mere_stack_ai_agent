import { Memory, MemoryCategory } from '../types';
import { readStorage, writeStorage } from './storage';

const STORAGE_KEY = 'darkyn_memories_v1';

const SEED_MEMORIES: Memory[] = [
  {
    id: 'mem_01',
    title: 'Preferred Code Architecture Style',
    description:
      'Operator prefers strict TypeScript interfaces, modular service layers separated from React UI views, and zero unnecessary third-party abstractions.',
    category: 'Personal Preferences',
    createdAt: '2026-12-04',
    updatedAt: '2026-12-16',
    tags: ['typescript', 'architecture', 'clean-code'],
    pinned: true,
  },
  {
    id: 'mem_02',
    title: 'DARKYN Backend Migration Target',
    description:
      'Phase 2 backend will connect Node.js, Express, and MongoDB using REST + streaming endpoints matching the frontend service contracts.',
    category: 'Projects',
    createdAt: '2026-12-08',
    updatedAt: '2026-12-17',
    tags: ['node', 'express', 'mongodb', 'roadmap'],
    pinned: true,
  },
  {
    id: 'mem_03',
    title: 'Distributed Systems & Retrieval Study Track',
    description:
      'Currently exploring hybrid vector + keyword retrieval, semantic chunking strategies, and deterministic agent permission boundaries.',
    category: 'Learning & Education',
    createdAt: '2026-12-10',
    updatedAt: '2026-12-14',
    tags: ['rag', 'search', 'systems'],
    pinned: false,
  },
  {
    id: 'mem_04',
    title: 'Action Confirmation Policy',
    description:
      'Never trigger external network mutations or file deletions automatically; always surface a clear approval card first.',
    category: 'Important Notes',
    createdAt: '2026-12-11',
    updatedAt: '2026-12-15',
    tags: ['security', 'permissions', 'policy'],
    pinned: true,
  },
  {
    id: 'mem_05',
    title: 'Daily Focus Window',
    description:
      'Primary deep-work engineering window runs 08:30 to 11:30 local time; schedule non-urgent notifications outside this block.',
    category: 'Frequently Used Information',
    createdAt: '2026-12-12',
    updatedAt: '2026-12-12',
    tags: ['schedule', 'deep-work'],
    pinned: false,
  },
  {
    id: 'mem_06',
    title: 'Insight: Concise Briefing Format',
    description:
      'Operator responds best to structured bullet summaries followed by actionable code blocks when reviewing engineering topics.',
    category: 'Conversation Insights',
    createdAt: '2026-12-15',
    updatedAt: '2026-12-16',
    tags: ['formatting', 'preferences'],
    pinned: false,
  },
];

export const MEMORY_CATEGORIES: MemoryCategory[] = [
  'Personal Preferences',
  'Learning & Education',
  'Projects',
  'Important Notes',
  'Frequently Used Information',
  'Conversation Insights',
];

export const memoryService = {
  listMemories(): Memory[] {
    return readStorage<Memory[]>(STORAGE_KEY, SEED_MEMORIES);
  },

  saveMemories(memories: Memory[]): void {
    writeStorage(STORAGE_KEY, memories);
  },

  createMemory(input: Omit<Memory, 'id' | 'createdAt' | 'updatedAt'>): Memory[] {
    const today = new Date().toISOString().slice(0, 10);
    const created: Memory = {
      ...input,
      id: `mem_${Date.now()}`,
      createdAt: today,
      updatedAt: today,
    };
    const updated = [created, ...this.listMemories()];
    this.saveMemories(updated);
    return updated;
  },

  updateMemory(id: string, patch: Partial<Omit<Memory, 'id' | 'createdAt'>>): Memory[] {
    const today = new Date().toISOString().slice(0, 10);
    const updated = this.listMemories().map((m) =>
      m.id === id ? { ...m, ...patch, updatedAt: today } : m
    );
    this.saveMemories(updated);
    return updated;
  },

  deleteMemory(id: string): Memory[] {
    const updated = this.listMemories().filter((m) => m.id !== id);
    this.saveMemories(updated);
    return updated;
  },

  togglePin(id: string): Memory[] {
    const updated = this.listMemories().map((m) =>
      m.id === id ? { ...m, pinned: !m.pinned } : m
    );
    this.saveMemories(updated);
    return updated;
  },
};
