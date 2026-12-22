import { Conversation, Message } from '../types';
import { apiRequest } from './apiClient';

interface BackendConversation {
  _id: string;
  title?: string;
  updatedAt: string;
}

interface BackendMessage {
  _id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

interface ConversationListResponse {
  success: boolean;
  conversations: BackendConversation[];
}

interface ConversationResponse {
  success: boolean;
  conversation: BackendConversation;
  messages: BackendMessage[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBackendConversation(value: unknown): value is BackendConversation {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

function isBackendMessage(value: unknown): value is BackendMessage {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.conversationId === 'string' &&
    (value.role === 'user' || value.role === 'assistant') &&
    typeof value.content === 'string' &&
    typeof value.createdAt === 'string'
  );
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Unknown'
    : date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function mapConversation(record: BackendConversation, messages: Message[] = []): Conversation {
  const latestMessage = messages[messages.length - 1];
  return {
    id: record._id,
    title: record.title || 'New Conversation',
    category: 'General',
    updatedAt: formatUpdatedAt(record.updatedAt),
    preview: latestMessage?.content.slice(0, 72) || 'No messages yet.',
    messages,
  };
}

function mapMessage(record: BackendMessage): Message {
  if (
    typeof record._id !== 'string' ||
    typeof record.conversationId !== 'string' ||
    (record.role !== 'user' && record.role !== 'assistant') ||
    typeof record.content !== 'string' ||
    typeof record.createdAt !== 'string'
  ) {
    throw new Error('The backend returned an invalid conversation message.');
  }
  const date = new Date(record.createdAt);
  return {
    id: record._id,
    conversationId: record.conversationId,
    role: record.role,
    content: record.content,
    timestamp: Number.isNaN(date.getTime())
      ? 'Unknown'
      : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export const conversationService = {
  async listConversations(): Promise<Conversation[]> {
    const response = await apiRequest<ConversationListResponse>('/conversations');
    if (response.success !== true || !Array.isArray(response.conversations)) {
      throw new Error('The backend returned an invalid conversation list.');
    }
    return response.conversations.map((conversation) => {
      if (!isBackendConversation(conversation)) {
        throw new Error('The backend returned an invalid conversation.');
      }
      return mapConversation(conversation);
    });
  },

  async getConversation(id: string): Promise<Conversation> {
    const response = await apiRequest<ConversationResponse>(
      `/conversations/${encodeURIComponent(id)}`
    );
    if (
      response.success !== true ||
      !Array.isArray(response.messages) ||
      !isBackendConversation(response.conversation)
    ) {
      throw new Error('The backend returned an invalid conversation.');
    }
    if (!response.messages.every(isBackendMessage)) {
      throw new Error('The backend returned invalid conversation history.');
    }
    return mapConversation(
      response.conversation,
      response.messages.map((message) => mapMessage(message))
    );
  },

  async createConversation(): Promise<Conversation> {
    const response = await apiRequest<{ success: boolean; conversation: BackendConversation }>(
      '/conversations',
      { method: 'POST', body: JSON.stringify({}) }
    );
    if (response.success !== true || !isBackendConversation(response.conversation)) {
      throw new Error('The backend returned an invalid new conversation.');
    }
    return mapConversation(response.conversation);
  },

  async deleteConversation(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean }>(
      `/conversations/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (response.success !== true) {
      throw new Error('The backend could not delete this conversation.');
    }
  },
};
