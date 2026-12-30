// Core Domain Interfaces for PROJECT DARKYN — NIGHT SHIELD (Frontend Prototype)

export type NavSection =
  | 'overview'
  | 'assistant'
  | 'voice'
  | 'memory'
  | 'knowledge'
  | 'web'
  | 'tasks'
  | 'settings';

export interface User {
  id: string;
  name: string;
  role: string;
  email: string;
  clearance: string;
  avatarInitials: string;
}

export type ConversationCategory =
  | 'General'
  | 'Engineering'
  | 'Research'
  | 'Planning'
  | 'Documents';

export interface MessageAttachment {
  id: string;
  name: string;
  type: string;
  size: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  feedback?: 'up' | 'down' | null;
  attachments?: MessageAttachment[];
  isStreaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  category: ConversationCategory;
  updatedAt: string;
  preview: string;
  messages: Message[];
}

export type MemoryCategory =
  | 'Personal Preferences'
  | 'Learning & Education'
  | 'Projects'
  | 'Important Notes'
  | 'Frequently Used Information'
  | 'Conversation Insights';

export interface Memory {
  id: string;
  title: string;
  description: string;
  category: MemoryCategory;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  pinned: boolean;
}

export interface MemorySuggestion {
  id: string;
  content: string;
  category: MemoryCategory;
  sourceConversationId: string | null;
  createdAt: string;
}

export type DocumentProcessingStatus = 'Uploaded' | 'Processing' | 'Indexed' | 'Failed';

export interface Document {
  id: string;
  name: string;
  fileType: string;
  sizeBytes: number;
  sizeLabel: string;
  uploadedAt: string;
  status: DocumentProcessingStatus;
  entriesCount: number;
  summary: string;
  extractedText: string;
  keyConcepts: string[];
}

export interface SearchResult {
  id: string;
  title: string;
  websiteName: string;
  description: string;
  url: string;
  publishedAt?: string;
}

export interface ResearchBrief {
  id: string;
  topic: string;
  summary: string;
  findings: string[];
  sources: { title: string; url: string }[];
  savedAt: string;
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type TaskStatus = 'Pending' | 'Scheduled' | 'Completed';
export type TaskCategory = 'Intelligence' | 'Engineering' | 'Personal' | 'System';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: TaskCategory;
  dueDate: string;
  createdAt: string;
}

export type TaskRecurrence = 'none' | 'daily' | 'weekly';
export type ReminderStatus = 'pending' | 'processing' | 'delivered' | 'cancelled' | 'failed';

export interface Reminder {
  id: string;
  taskId: string;
  taskTitle: string;
  message: string;
  scheduledAt: string;
  timeZone: string;
  recurrence: TaskRecurrence;
  status: ReminderStatus;
  lastDeliveredAt: string | null;
}

export interface ReminderNotification {
  id: string;
  reminderId: string;
  taskId: string;
  taskTitle: string;
  message: string;
  scheduledFor: string;
  deliveredAt: string;
}

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export interface VoiceTranscriptEntry {
  id: string;
  speaker: 'operator' | 'darkyn';
  text: string;
  timestamp: string;
}

export interface AssistantSettings {
  general: {
    assistantName: string;
    personality: 'Analytical & Direct' | 'Tactical & Concise' | 'Warm & Socratic' | 'Executive Strategist';
    responseStyle: 'Balanced' | 'Concise' | 'Detailed';
    preferredLanguage: string;
  };
  voice: {
    voiceName: string;
    speechRate: number;
    volume: number;
    language: string;
  };
  appearance: {
    darkTheme: 'Night Shield Void' | 'Deep Navy' | 'Obsidian Glass';
    accentColor: 'Ice Blue' | 'Pure White' | 'Subtle Red';
    density: 'Compact' | 'Comfortable' | 'Spacious';
  };
  privacy: {
    autoSaveMemory: boolean;
    requireActionApproval: boolean;
    localOnlySimulation: boolean;
    telemetryRetentionDays: number;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'alert';
  read: boolean;
}

export interface ActivityFeedItem {
  id: string;
  title: string;
  category: string;
  timestamp: string;
  type: 'chat' | 'voice' | 'memory' | 'document' | 'task' | 'web';
}
