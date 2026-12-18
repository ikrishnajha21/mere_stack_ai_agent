import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Search,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { Conversation, ConversationCategory, Message, MessageAttachment } from '../../types';
import { chatService } from '../../services/chatService';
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
  const [selectedId, setSelectedId] = useState<string | null>(
    conversations[0]?.id || null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ConversationCategory>('All');
  const [inputText, setInputText] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<MessageAttachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [streamingTargetId, setStreamingTargetId] = useState<string | null>(null);

  const streamTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const voice = useVoiceAssistant({
    language: 'en-US',
    voiceName: 'System Default',
    speechRate: 1,
    volume: 0.9,
    onFinalTranscript: (spoken) => {
      setInputText((prev) => (prev ? `${prev} ${spoken}` : spoken));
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
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, streamingContent]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) {
        window.clearInterval(streamTimerRef.current);
      }
    };
  }, []);

  const stopStreaming = () => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    if (isStreaming && streamingTargetId && streamingContent) {
      const updated = conversations.map((c) => {
        if (c.id !== streamingTargetId) return c;
        const partialMsg: Message = {
          id: `msg_${Date.now()}_a`,
          conversationId: c.id,
          role: 'assistant',
          content: `${streamingContent}\n\n*(Generation stopped by operator)*`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          feedback: null,
        };
        return {
          ...c,
          messages: [...c.messages, partialMsg],
          preview: streamingContent.slice(0, 72),
        };
      });
      chatService.saveConversations(updated);
      onConversationsChange(updated);
    }
    setIsStreaming(false);
    setStreamingContent('');
    setStreamingTargetId(null);
  };

  const handleNewConversation = () => {
    if (isStreaming) stopStreaming();
    const conv = chatService.createConversation(
      selectedCategory === 'All' ? 'General' : selectedCategory,
      'New Session'
    );
    const updated = [conv, ...conversations];
    onConversationsChange(updated);
    setSelectedId(conv.id);
    onLogActivity('Started a new AI Assistant session', 'AI Assistant');
  };

  const handleDeleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isStreaming && streamingTargetId === id) stopStreaming();
    const updated = chatService.deleteConversation(id);
    onConversationsChange(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id || null);
    }
  };

  const handleClearConversation = () => {
    if (!activeConversation) return;
    if (isStreaming) stopStreaming();
    const updated = chatService.clearConversationMessages(activeConversation.id);
    onConversationsChange(updated);
  };

  const runSimulatedStream = (
    targetConvId: string,
    baseConversations: Conversation[],
    promptText: string,
    attachments?: MessageAttachment[]
  ) => {
    const fullMessage = chatService.buildAssistantMessage(targetConvId, promptText, attachments);
    const tokens = fullMessage.content.split(' ');
    let cursor = 0;

    setIsStreaming(true);
    setStreamingTargetId(targetConvId);
    setStreamingContent('');

    streamTimerRef.current = window.setInterval(() => {
      cursor = Math.min(tokens.length, cursor + 3);
      const nextText = tokens.slice(0, cursor).join(' ');
      setStreamingContent(nextText);

      if (cursor >= tokens.length) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current);
          streamTimerRef.current = null;
        }
        const finalized = baseConversations.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                messages: [...c.messages, fullMessage],
                preview: fullMessage.content.replace(/[#`*>\n]/g, ' ').trim().slice(0, 72),
                updatedAt: `Today · ${fullMessage.timestamp}`,
              }
            : c
        );
        chatService.saveConversations(finalized);
        onConversationsChange(finalized);
        setIsStreaming(false);
        setStreamingContent('');
        setStreamingTargetId(null);
      }
    }, 35);
  };

  const handleSend = (overridePrompt?: string) => {
    const text = (overridePrompt ?? inputText).trim();
    if ((!text && pendingAttachments.length === 0) || isStreaming) return;

    let targetConv = activeConversation;
    let workingConversations = [...conversations];

    if (!targetConv) {
      const title = text.slice(0, 40) || 'New Session';
      targetConv = chatService.createConversation('General', title);
      workingConversations = [targetConv, ...workingConversations];
      setSelectedId(targetConv.id);
    }

    const userMsg = chatService.buildUserMessage(
      targetConv.id,
      text || 'Analyze attached file(s).',
      pendingAttachments.length > 0 ? pendingAttachments : undefined
    );

    const isFirstMessage = targetConv.messages.length === 0;
    const withUser = workingConversations.map((c) =>
      c.id === targetConv!.id
        ? {
            ...c,
            title: isFirstMessage && text ? text.slice(0, 42) : c.title,
            messages: [...c.messages, userMsg],
            updatedAt: `Today · ${userMsg.timestamp}`,
          }
        : c
    );

    chatService.saveConversations(withUser);
    onConversationsChange(withUser);
    onLogActivity(`Conversation: "${(text || 'Attachment').slice(0, 36)}"`, 'AI Assistant');

    const sentAttachments = [...pendingAttachments];
    setInputText('');
    setPendingAttachments([]);

    runSimulatedStream(targetConv.id, withUser, userMsg.content, sentAttachments);
  };

  const handleRegenerate = () => {
    if (!activeConversation || isStreaming) return;
    const msgs = [...activeConversation.messages];
    const lastMsg = msgs[msgs.length - 1];
    if (!lastMsg || lastMsg.role !== 'assistant') return;

    const trimmedMsgs = msgs.slice(0, -1);
    const lastUser = [...trimmedMsgs].reverse().find((m) => m.role === 'user');
    const promptText = lastUser?.content || 'Summarize previous response';

    const updated = conversations.map((c) =>
      c.id === activeConversation.id ? { ...c, messages: trimmedMsgs } : c
    );
    chatService.saveConversations(updated);
    onConversationsChange(updated);

    runSimulatedStream(activeConversation.id, updated, promptText, lastUser?.attachments);
  };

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
        <NSButton variant="primary" onClick={handleNewConversation} className="w-full">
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
              No matching sessions.
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = conv.id === activeConversation?.id;
              return (
                <div
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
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
            <NSButton variant="ghost" size="sm" onClick={handleClearConversation}>
              <Trash2 size={12} />
              <span>Clear</span>
            </NSButton>
          )}
        </div>

        {/* Messages or Welcome State */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
          {showWelcomeScreen && !isStreaming ? (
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
                    onRegenerate={handleRegenerate}
                    onFeedback={(fb) => {
                      const updated = chatService.setMessageFeedback(
                        activeConversation.id,
                        msg.id,
                        fb
                      );
                      onConversationsChange(updated);
                    }}
                  />
                </React.Fragment>
              ))}

              {isStreaming && streamingTargetId === activeConversation?.id && (
                <MessageBubble
                  message={{
                    id: 'streaming_now',
                    conversationId: activeConversation.id,
                    role: 'assistant',
                    content: streamingContent,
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

            {isStreaming ? (
              <NSButton variant="danger" onClick={stopStreaming}>
                <Square size={13} />
                <span>Stop</span>
              </NSButton>
            ) : (
              <NSButton
                variant="primary"
                onClick={() => handleSend()}
                disabled={!inputText.trim() && pendingAttachments.length === 0}
              >
                <Send size={13} />
                <span className="hidden sm:inline">Send</span>
              </NSButton>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
