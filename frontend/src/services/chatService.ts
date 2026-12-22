import { Conversation, Message, MessageAttachment } from '../types';
import { apiRequest } from './apiClient';

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

interface ChatResponse {
  success: boolean;
  conversationId: string;
  userMessage: string | { content?: string };
  aiResponse: string;
}

export const chatService = {
  async sendMessage(conversationId: string, content: string): Promise<string> {
    const response = await apiRequest<ChatResponse>('/chat', {
      method: 'POST',
      body: JSON.stringify({ conversationId, message: content }),
    });
    const userContent =
      typeof response.userMessage === 'string'
        ? response.userMessage
        : response.userMessage?.content;
    if (
      response.success !== true ||
      response.conversationId !== conversationId ||
      typeof response.aiResponse !== 'string' ||
      !response.aiResponse.trim() ||
      (typeof userContent === 'string' && userContent.trim() !== content.trim())
    ) {
      throw new Error('The backend returned an invalid chat response.');
    }
    return response.aiResponse;
  },

  buildUserMessage(
    conversationId: string,
    content: string,
    attachments?: MessageAttachment[]
  ): Message {
    return {
      id: `local_${Date.now()}_u`,
      conversationId,
      role: 'user',
      content,
      timestamp: nowTime(),
      attachments,
    };
  },

  updateMessageFeedback(
    conversations: Conversation[],
    conversationId: string,
    messageId: string,
    feedback: 'up' | 'down' | null
  ): Conversation[] {
    return conversations.map((conv) =>
      conv.id === conversationId
        ? {
            ...conv,
            messages: conv.messages.map((message) =>
              message.id === messageId ? { ...message, feedback } : message
            ),
          }
        : conv
    );
  },
};
