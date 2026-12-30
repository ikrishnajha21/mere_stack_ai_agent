import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { Conversation, ConversationCategory, Message, MessageAttachment } from '../../types';
import { chatService } from '../../services/chatService';
import { conversationService } from '../../services/conversationService';
import { formatBytes } from '../../services/documentService';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';
import DarkynOrb from '../shared/DarkynOrb';
import MessageBubble from '../assistant/MessageBubble';
import { NSButton } from '../shared/NightShieldUI';

interface AssistantViewProps {
  assistantName: string;
  conversations: Conversation[];
  onConversationsChange: (updated: Conversation[]) => void;
  onLogActivity: (title: string, category: string) => void;
}

const CATEGORIES: ('All' | ConversationCategory)[] = [
  'All',
  'General',
  'Engineering',
  'Research',
  'Planning',
  'Documents',
];

const SUGGESTED_PROMPTS = [
  'Explain a technical concept.',
  'Analyze a document.',
  'Search for something online.',
  'Organize my tasks.',
  'Summarize previous conversations.',
  'Help me with programming.',
];

export default function AssistantView({
  assistantName,
  conversations,
  onConversationsChange,
  onLogActivity,
}: AssistantViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ConversationCategory>('All');
  const [inputText, setInputText] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<MessageAttachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const sendingRef = useRef(false);
  const creatingConversationRef = useRef(false);
  const selectionRequestRef = useRef(0);
  const voiceSubmitRef = useRef<(text: string) => void>(() => {});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const voice = useVoiceAssistant({
    language: 'en-US',
    voiceName: 'System Default',
    speechRate: 1,
    volume: 0.9,
    onFinalTranscript: (spoken) => {
      voiceSubmitRef.current(spoken);
    },
  });

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      const catOk = selectedCategory === 'All' || conv.category === selectedCategory;
      const queryOk =
        !q ||
        conv.title.toLowerCase().includes(q) ||
        conv.preview.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [conversations, searchQuery, selectedCategory]);

  useEffect(() => {
    if (activeConversation?.messages.length) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeConversation?.messages.length, isStreaming]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: MessageAttachment[] = Array.from<File>(files).map((f) => ({
      id: `att_${Date.now()}_${f.name}`,
      name: f.name,
      type: f.type || 'file',
      size: formatBytes(f.size),
    }));
    setPendingAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleSelectConversation = async (id: string, conversationList = conversations) => {
    setSelectedId(id);
    setRequestError(null);
    const requestId = ++selectionRequestRef.current;
    setLoadingConversation(true);
    try {
      const loaded = await conversationService.getConversation(id);
      if (requestId !== selectionRequestRef.current) return;
      onConversationsChange(
        conversationList.map((conversation) =>
          conversation.id === id ? loaded : conversation
        )
      );
    } catch (error) {
      if (requestId === selectionRequestRef.current) {
        setRequestError(error instanceof Error ? error.message : 'Unable to load conversation.');
      }
    } finally {
      if (requestId === selectionRequestRef.current) setLoadingConversation(false);
    }
  };

  useEffect(() => {
    if (!selectedId && conversations.length > 0) {
      void handleSelectConversation(conversations[0].id);
    }
  }, [conversations, selectedId]);

  const handleNewConversation = async () => {
    if (creatingConversationRef.current || isStreaming) return;
    creatingConversationRef.current = true;
    setIsCreatingConversation(true);
    setRequestError(null);
    try {
      const conversation = await conversationService.createConversation();
      onConversationsChange([conversation, ...conversations]);
      setSelectedId(conversation.id);
      onLogActivity('Started a new AI Assistant session', 'AI Assistant');
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to create conversation.');
    } finally {
      creatingConversationRef.current = false;
      setIsCreatingConversation(false);
    }
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isStreaming) return;
    setRequestError(null);
    try {
      await conversationService.deleteConversation(id);
      const updated = conversations.filter((conversation) => conversation.id !== id);
      onConversationsChange(updated);
      if (selectedId === id) {
        setSelectedId(null);
        if (updated[0]) void handleSelectConversation(updated[0].id, updated);
      }
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to delete conversation.');
    }
  };

  const handleSend = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? inputText).trim();
    if (
      sendingRef.current ||
      creatingConversationRef.current ||
      loadingConversation ||
      (!text && pendingAttachments.length === 0)
    ) return;
    if (pendingAttachments.length > 0) {
      setRequestError('The backend chat endpoint accepts text only. Remove attachments before sending.');
      return;
    }
    if (!text) return;

    sendingRef.current = true;
    setIsStreaming(true);
    setRequestError(null);
    try {
      let targetConversation = activeConversation;
      let baseConversations = conversations;
      if (!targetConversation) {
        targetConversation = await conversationService.createConversation();
        baseConversations = [targetConversation, ...conversations];
        onConversationsChange(baseConversations);
        setSelectedId(targetConversation.id);
      }

      const userMessage = chatService.buildUserMessage(targetConversation.id, text);
      const withUser = baseConversations.map((conversation) =>
        conversation.id === targetConversation?.id
          ? {
              ...conversation,
              messages: [...conversation.messages, userMessage],
              preview: text.slice(0, 72),
              updatedAt: `Today · ${userMessage.timestamp}`,
            }
          : conversation
      );
      onConversationsChange(withUser);
      setInputText('');
      onLogActivity(`Conversation: "${text.slice(0, 36)}"`, 'AI Assistant');

      const answer = await chatService.sendMessage(targetConversation.id, text);
      const assistantMessage: Message = {
        id: `local_${Date.now()}_a`,
        conversationId: targetConversation.id,
        role: 'assistant',
        content: answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        feedback: null,
      };
      onConversationsChange(
        withUser.map((conversation) =>
          conversation.id === targetConversation?.id
            ? {
                ...conversation,
                messages: [...conversation.messages, assistantMessage],
                preview: answer.replace(/[#`*>\n]/g, ' ').trim().slice(0, 72),
              }
            : conversation
        )
      );
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to send message.');
    } finally {
      sendingRef.current = false;
      setIsStreaming(false);
    }
  };

  voiceSubmitRef.current = (text) => {
    setInputText(text);
    setRequestError(null);
  };

  const lastAssistantId = useMemo(() => {
    if (!activeConversation) return null;
    const found = [...activeConversation.messages].reverse().find((m) => m.role === 'assistant');
    return found?.id || null;
  }, [activeConversation]);

  const showWelcomeScreen = !activeConversation || activeConversation.messages.length === 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[calc(100vh-8.5rem)]">
      {/* Conversation Sidebar */}
      <aside className="lg:col-span-4 xl:col-span-3 rounded-xl bg-black/60 backdrop-blur-lg border border-white/10 p-4 flex flex-col gap-3.5 max-h-[380px] lg:max-h-[calc(100vh-8.5rem)]">
        <NSButton
          variant="primary"
          onClick={handleNewConversation}
          disabled={isStreaming || isCreatingConversation}
          className="w-full"
        >
          <Plus size={14} />
          <span>New Conversation</span>
        </NSButton>

        {/* Search Conversations */}
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search threads..."
            className="w-full pl-8 pr-3 py-2 rounded-md bg-black/50 border border-white/10 focus:border-white/30 text-xs font-mono text-white placeholder-slate-500 outline-none transition-colors"
          />
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer border ${
                selectedCategory === cat
                  ? 'bg-white text-black border-white font-bold'
                  : 'bg-black/40 text-slate-400 border-white/10 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {filteredConversations.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-slate-500">
              {conversations.length ? 'No matching sessions.' : 'No conversations yet. Start a new session.'}
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = conv.id === activeConversation?.id;
              return (
                <div
                  key={conv.id}
                  onClick={() => void handleSelectConversation(conv.id)}
                  className={`group p-3 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white/10 border-white/25'
                      : 'bg-black/40 border-white/5 hover:bg-white/[0.04] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MessageSquare
                        size={12}
                        className={isSelected ? 'text-white shrink-0' : 'text-slate-500 shrink-0'}
                      />
                      <span className="text-xs font-medium text-white truncate">{conv.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(conv.id, e)}
                      disabled={isStreaming}
                      className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-opacity cursor-pointer"
                      aria-label="Delete conversation"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-1">{conv.preview}</p>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mt-1.5">
                    <span>{conv.category}</span>
                    <span>{conv.updatedAt}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Chat Workspace */}
      <section className="lg:col-span-8 xl:col-span-9 rounded-xl bg-black/60 backdrop-blur-lg border border-white/10 flex flex-col overflow-hidden max-h-[calc(100vh-8.5rem)]">
        {/* Chat Top Header */}
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white truncate">
              {activeConversation ? activeConversation.title : `${assistantName || 'DARKYN'} Intelligence`}
            </h2>
          </div>

          {activeConversation && activeConversation.messages.length > 0 && (
            <NSButton
              variant="ghost"
              size="sm"
              onClick={() =>
                setRequestError('The backend does not provide an endpoint to clear messages from a conversation.')
              }
            >
              <Trash2 size={12} />
              <span>Clear</span>
            </NSButton>
          )}
        </div>

        {/* Messages or Welcome State */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
          {requestError && (
            <div
              role="alert"
              className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-xs font-mono text-red-300"
            >
              {requestError}
            </div>
          )}
          {loadingConversation && (
            <div className="text-center text-xs font-mono text-slate-400">Loading conversation history...</div>
          )}
          {showWelcomeScreen && !isStreaming && !loadingConversation ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-6 space-y-6">
              <DarkynOrb state="idle" size="md" label={`${assistantName || 'DARKYN'} STANDBY`} />
              <div className="space-y-1.5">
                <h3 className="text-lg font-sans font-bold uppercase tracking-wide text-white">
                  {assistantName || 'DARKYN'} Conversational Shell
                </h3>
                <p className="text-xs font-mono text-slate-400">
                  Select a prompt below or issue a direct command.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="p-3.5 rounded-lg bg-black/45 hover:bg-white/[0.06] border border-white/10 hover:border-white/25 text-left text-xs text-slate-200 hover:text-white transition-all cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeConversation?.messages.map((msg) => (
                <React.Fragment key={msg.id}>
                  <MessageBubble
                    message={msg}
                    assistantName={assistantName}
                    isLastAssistant={msg.id === lastAssistantId}
                    onFeedback={(fb) => {
                      const updated = chatService.updateMessageFeedback(
                        conversations,
                        activeConversation.id,
                        msg.id,
                        fb
                      );
                      onConversationsChange(updated);
                    }}
                  />
                </React.Fragment>
              ))}

              {isStreaming && activeConversation && (
                <MessageBubble
                  message={{
                    id: `loading_${activeConversation.id}`,
                    conversationId: activeConversation.id,
                    role: 'assistant',
                    content: '',
                    timestamp: 'Now',
                    isStreaming: true,
                  }}
                  assistantName={assistantName}
                />
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Message Input Area */}
        <div className="p-4 border-t border-white/10 bg-black/50 space-y-2.5">
          {pendingAttachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {pendingAttachments.map((att) => (
                <span
                  key={att.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/5 border border-white/15 text-xs font-mono text-blue-200"
                >
                  <Paperclip size={12} />
                  <span>{att.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAttachments((prev) => prev.filter((a) => a.id !== att.id))
                    }
                    className="text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Remove attachment"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          {voice.voiceState === 'listening' && (
            <div className="text-xs font-mono text-blue-200 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-300 animate-pulse" />
              <span>Listening: {voice.interimTranscript || 'Speak now...'}</span>
            </div>
          )}

          {voice.errorMessage && (
            <div className="text-xs font-mono text-red-400">{voice.errorMessage}</div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 rounded-md bg-black/50 hover:bg-white/10 border border-white/10 hover:border-white/25 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              title="Attach file"
              aria-label="Attach file"
            >
              <Paperclip size={16} />
            </button>

            <button
              type="button"
              onClick={() =>
                voice.voiceState === 'listening' ? voice.stopListening() : voice.startListening()
              }
              className={`p-2.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                voice.voiceState === 'listening'
                  ? 'bg-white text-black border-white'
                  : 'bg-black/50 hover:bg-white/10 border-white/10 hover:border-white/25 text-slate-300 hover:text-white'
              }`}
              title="Voice dictation"
              aria-label="Voice dictation"
            >
              {voice.voiceState === 'listening' ? <MicOff size={16} /> : <Mic size={16} />}
            </button>

            <textarea
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`Message ${assistantName || 'DARKYN'}...`}
              className="flex-1 resize-none px-3.5 py-2.5 rounded-md bg-black/50 border border-white/10 focus:border-white/35 text-[13.5px] text-white placeholder-slate-500 outline-none max-h-36 transition-colors"
            />

            <NSButton
              variant="primary"
              onClick={() => void handleSend()}
              disabled={isStreaming || (!inputText.trim() && pendingAttachments.length === 0)}
            >
              <Send size={13} />
              <span className="hidden sm:inline">{isStreaming ? 'Sending' : 'Send'}</span>
            </NSButton>
          </div>
        </div>
      </section>
    </div>
  );
}
