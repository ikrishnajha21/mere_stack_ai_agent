import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Mic, MicOff, Play, Square, Trash2, Volume2, VolumeX } from 'lucide-react';
import { AssistantSettings, Conversation, Message, VoiceState, VoiceTranscriptEntry } from '../../types';
import { voiceService } from '../../services/voiceService';
import { chatService } from '../../services/chatService';
import { conversationService } from '../../services/conversationService';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';
import DarkynOrb from '../shared/DarkynOrb';
import { NSButton, NSCard } from '../shared/NightShieldUI';
import { cardEntranceVariants } from '../../utils/motion';

interface VoiceViewProps {
  assistantName: string;
  voiceSettings: AssistantSettings['voice'];
  conversations: Conversation[];
  onConversationsChange: (updated: Conversation[]) => void;
  onUpdateVoiceSettings: (patch: Partial<AssistantSettings['voice']>) => void;
  onLogActivity: (title: string, category: string) => void;
}

const LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'de-DE', label: 'German' },
];

const QUICK_VOICE_COMMANDS = [
  'What is the system status?',
  'Check my pending tasks',
  'Tell me the current time and date',
  'Check my Memory Vault',
];

export default function VoiceView({
  assistantName,
  voiceSettings,
  conversations,
  onConversationsChange,
  onUpdateVoiceSettings,
  onLogActivity,
}: VoiceViewProps) {
  const [transcript, setTranscript] = useState<VoiceTranscriptEntry[]>(() =>
    voiceService.getTranscript()
  );
  const [recognizedPreview, setRecognizedPreview] = useState('');
  const [hasPendingTranscript, setHasPendingTranscript] = useState(false);
  const [replyPreview, setReplyPreview] = useState('');
  const [previewStateOverride, setPreviewStateOverride] = useState<VoiceState | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const processingRef = useRef(false);
  const lastAudibleVolumeRef = useRef(voiceSettings.volume || 0.9);
  if (voiceSettings.volume > 0) lastAudibleVolumeRef.current = voiceSettings.volume;

  const handleProcessSpokenText = async (spokenText: string) => {
    const clean = spokenText.trim();
    if (!clean || processingRef.current) return;
    processingRef.current = true;
    setIsProcessing(true);
    setHasPendingTranscript(false);
    setRequestError(null);
    setRecognizedPreview(clean);
    voice.setVoiceState('processing');

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const operatorEntry: VoiceTranscriptEntry = {
      id: `vt_${Date.now()}_u`,
      speaker: 'operator',
      text: clean,
      timestamp: nowTime,
    };

    const withOperator = [...transcript, operatorEntry];
    setTranscript(withOperator);
    voiceService.saveTranscript(withOperator);
    onLogActivity(`Voice command: "${clean.slice(0, 32)}"`, 'Voice Command');

    try {
      let conversation = conversations[0];
      let baseConversations = conversations;
      if (!conversation) {
        conversation = await conversationService.createConversation();
        baseConversations = [conversation];
        onConversationsChange(baseConversations);
      }

      const userMessage = chatService.buildUserMessage(conversation.id, clean);
      const withUser = baseConversations.map((item) =>
        item.id === conversation?.id
          ? {
              ...item,
              messages: [...item.messages, userMessage],
              preview: clean.slice(0, 72),
              updatedAt: `Today · ${userMessage.timestamp}`,
            }
          : item
      );
      onConversationsChange(withUser);

      const answer = await chatService.sendMessage(conversation.id, clean);
      const assistantMessage: Message = {
        id: `local_${Date.now()}_a`,
        conversationId: conversation.id,
        role: 'assistant',
        content: answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const updatedConversation = withUser.find((item) => item.id === conversation?.id);
      if (updatedConversation) {
        onConversationsChange([
          {
            ...updatedConversation,
            messages: [...updatedConversation.messages, assistantMessage],
            preview: answer.replace(/[#`*>\n]/g, ' ').trim().slice(0, 72),
          },
          ...withUser.filter((item) => item.id !== conversation?.id),
        ]);
      }

      const aiEntry: VoiceTranscriptEntry = {
        id: `vt_${Date.now()}_a`,
        speaker: 'darkyn',
        text: answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const updatedTranscript = [...withOperator, aiEntry];
      setTranscript(updatedTranscript);
      voiceService.saveTranscript(updatedTranscript);
      setReplyPreview(answer);
      voice.speak(answer);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to send voice message.';
      setRequestError(message);
      voice.setErrorMessage(message);
      voice.setVoiceState('error');
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  const voice = useVoiceAssistant({
    language: voiceSettings.language,
    voiceName: voiceSettings.voiceName,
    speechRate: voiceSettings.speechRate,
    volume: voiceSettings.volume,
    onFinalTranscript: (text) => {
      setRecognizedPreview(text);
      setHasPendingTranscript(true);
      setRequestError(null);
    },
  });

  const activeOrbState: VoiceState = previewStateOverride || voice.voiceState;

  const triggerVoicePrompt = (phrase: string) => {
    if (processingRef.current) return;
    setPreviewStateOverride(null);
    voice.setErrorMessage(null);
    voice.setVoiceState('processing');
    void handleProcessSpokenText(phrase);
  };

  const handleClearTranscript = () => {
    voice.stopListening();
    voice.stopSpeaking();
    const reset = voiceService.clearTranscript();
    setTranscript(reset);
    setRecognizedPreview('');
    setHasPendingTranscript(false);
    setReplyPreview('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Central Voice Chamber */}
      <motion.section
        variants={cardEntranceVariants}
        initial="initial"
        animate="animate"
        className="xl:col-span-7"
      >
        <NSCard className="p-6 md:p-8 flex flex-col items-center justify-between gap-6">
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-slate-400">
              {voice.isRecognitionSupported
                ? `Browser Speech API · May use network (${voice.permissionState})`
                : 'Speech API Unavailable · Use quick text prompts'}
            </span>

            {/* Visual State Preview Switcher */}
            <div className="flex flex-wrap items-center gap-1">
              {(['idle', 'listening', 'processing', 'speaking', 'error'] as VoiceState[]).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      setPreviewStateOverride((prev) => (prev === st ? null : st))
                    }
                    className={`px-2 py-1 rounded text-[10px] font-mono uppercase transition-colors cursor-pointer border ${
                      activeOrbState === st
                        ? st === 'error'
                          ? 'bg-red-950/60 text-red-300 border-red-900/50'
                          : 'bg-white/15 text-white border-white/30'
                        : 'border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="py-4">
            <DarkynOrb
              state={activeOrbState}
              size="lg"
              label={activeOrbState.toUpperCase()}
            />
          </div>

          {/* Microphone Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <NSButton
              variant={voice.voiceState === 'listening' ? 'danger' : 'primary'}
              onClick={() => {
                setPreviewStateOverride(null);
                if (voice.voiceState === 'listening') {
                  voice.stopListening();
                } else {
                  voice.startListening();
                }
              }}
            >
              {voice.voiceState === 'listening' ? <MicOff size={15} /> : <Mic size={15} />}
              <span>
                {voice.voiceState === 'listening' ? 'Stop Listening' : 'Start Listening'}
              </span>
            </NSButton>

            {voice.isSpeaking ? (
              <NSButton variant="secondary" onClick={voice.stopSpeaking}>
                <Square size={13} className="text-red-400" />
                <span>Stop Audio</span>
              </NSButton>
            ) : (
              replyPreview && (
                <NSButton variant="secondary" onClick={() => voice.speak(replyPreview)}>
                  <Play size={13} />
                  <span>Replay</span>
                </NSButton>
              )
            )}

            <NSButton
              variant="secondary"
              onClick={() =>
                onUpdateVoiceSettings({
                  volume: voiceSettings.volume > 0 ? 0 : lastAudibleVolumeRef.current,
                })
              }
              aria-label={voiceSettings.volume > 0 ? 'Mute speech' : 'Unmute speech'}
            >
              {voiceSettings.volume > 0 ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{voiceSettings.volume > 0 ? 'Mute' : 'Unmute'}</span>
            </NSButton>
          </div>

          {(requestError || voice.errorMessage) && (
            <div className="w-full p-3 rounded-lg bg-red-950/35 border border-red-900/40 text-xs font-mono text-red-300 flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{requestError || voice.errorMessage}</span>
            </div>
          )}

          {/* Recognized Speech & AI Reply Previews */}
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-black/45 border border-white/10 space-y-1">
              <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                Recognized Speech
              </div>
              <p className="text-xs text-slate-200 min-h-[2.25rem]">
                {voice.interimTranscript ||
                  recognizedPreview ||
                  'Awaiting voice input...'}
              </p>
              {hasPendingTranscript && (
                <div className="flex items-center gap-2 pt-2">
                  <NSButton
                    variant="primary"
                    size="sm"
                    disabled={isProcessing}
                    onClick={() => void handleProcessSpokenText(recognizedPreview)}
                  >
                    <Mic size={12} />
                    <span>Send to DARKYN</span>
                  </NSButton>
                  <NSButton
                    variant="secondary"
                    size="sm"
                    disabled={isProcessing}
                    onClick={() => {
                      setHasPendingTranscript(false);
                      setRecognizedPreview('');
                      voice.setInterimTranscript('');
                    }}
                  >
                    <span>Cancel</span>
                  </NSButton>
                </div>
              )}
            </div>
            <div className="p-3.5 rounded-lg bg-black/45 border border-white/10 space-y-1">
              <div className="text-[10px] font-mono text-blue-200 uppercase tracking-wider">
                {assistantName || 'DARKYN'} Reply
              </div>
              <p className="text-xs text-slate-300 min-h-[2.25rem]">
                {replyPreview || 'Spoken response will appear here.'}
              </p>
            </div>
          </div>

          {/* Quick prompts use the same backend chat path as recognized speech. */}
          <div className="w-full space-y-2 pt-2 border-t border-white/10">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              Quick Voice Prompts
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_VOICE_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => triggerVoicePrompt(cmd)}
                  className="px-3 py-1.5 rounded-md bg-black/45 hover:bg-white/10 border border-white/10 hover:border-white/25 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  "{cmd}"
                </button>
              ))}
            </div>
          </div>
        </NSCard>
      </motion.section>

      {/* Right Column: Voice Configuration & Transcript */}
      <div className="xl:col-span-5 space-y-6">
        <NSCard className="p-5 space-y-4">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            Voice Configuration
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1.5 block">
              <span className="text-[11px] font-mono text-slate-400">Language</span>
              <select
                value={voiceSettings.language}
                onChange={(e) => onUpdateVoiceSettings({ language: e.target.value })}
                className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 text-xs font-mono text-white outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] font-mono text-slate-400">Speech Voice</span>
              <select
                value={voiceSettings.voiceName}
                onChange={(e) => onUpdateVoiceSettings({ voiceName: e.target.value })}
                className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 text-xs font-mono text-white outline-none"
              >
                <option value="System Default">System Default</option>
                {voice.availableVoices.slice(0, 15).map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <label className="space-y-1 block">
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Rate</span>
                <span className="text-white">{voiceSettings.speechRate.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.6"
                max="1.6"
                step="0.1"
                value={voiceSettings.speechRate}
                onChange={(e) =>
                  onUpdateVoiceSettings({ speechRate: parseFloat(e.target.value) })
                }
                className="w-full accent-white cursor-pointer"
              />
            </label>

            <label className="space-y-1 block">
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Volume</span>
                <span className="text-white">{Math.round(voiceSettings.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={voiceSettings.volume}
                onChange={(e) =>
                  onUpdateVoiceSettings({ volume: parseFloat(e.target.value) })
                }
                className="w-full accent-white cursor-pointer"
              />
            </label>
          </div>
        </NSCard>

        <NSCard className="p-5 flex flex-col gap-3 max-h-[380px]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              Transcript
            </h3>
            <button
              type="button"
              onClick={handleClearTranscript}
              className="text-[11px] font-mono text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Trash2 size={12} />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {transcript.map((entry) => (
              <div
                key={entry.id}
                className={`p-3 rounded-lg border text-xs space-y-1 ${
                  entry.speaker === 'operator'
                    ? 'bg-white/10 border-white/20'
                    : 'bg-black/45 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className={entry.speaker === 'operator' ? 'text-white' : 'text-blue-200'}>
                    {entry.speaker === 'operator' ? 'OPERATOR' : assistantName || 'DARKYN'}
                  </span>
                  <span className="text-slate-500">{entry.timestamp}</span>
                </div>
                <p className="text-slate-200 leading-relaxed">{entry.text}</p>
              </div>
            ))}
          </div>
        </NSCard>
      </div>
    </div>
  );
}
