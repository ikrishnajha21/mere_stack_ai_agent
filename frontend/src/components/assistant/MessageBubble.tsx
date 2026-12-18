import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Paperclip, RefreshCw, Shield, ThumbsDown, ThumbsUp, User } from 'lucide-react';
import { Message } from '../../types';
import MarkdownRenderer from '../shared/MarkdownRenderer';
import { NSLoadingDots } from '../shared/NightShieldUI';
import { listItemVariants } from '../../utils/motion';

interface MessageBubbleProps {
  message: Message;
  assistantName: string;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
  onFeedback?: (feedback: 'up' | 'down' | null) => void;
}

export default function MessageBubble({
  message,
  assistantName,
  isLastAssistant,
  onRegenerate,
  onFeedback,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  if (message.role === 'user') {
    return (
      <motion.div
        variants={listItemVariants}
        initial="initial"
        animate="animate"
        className="flex justify-end"
      >
        <div className="max-w-[85%] md:max-w-[72%] space-y-1.5">
          <div className="flex items-center justify-end gap-2 text-[10px] font-mono text-slate-500">
            <span className="tabular-nums">{message.timestamp}</span>
            <span className="uppercase tracking-wider text-slate-300">Operator</span>
            <User size={11} className="text-slate-300" />
          </div>

          <div className="px-4 py-3 rounded-xl rounded-tr-sm bg-white/10 border border-white/15 text-[14px] text-white leading-relaxed backdrop-blur-md">
            {message.attachments && message.attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {message.attachments.map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-black/50 border border-white/10 text-[11px] font-mono text-blue-200"
                  >
                    <Paperclip size={11} />
                    {att.name} ({att.size})
                  </span>
                ))}
              </div>
            )}
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={listItemVariants}
      initial="initial"
      animate="animate"
      className="flex justify-start"
    >
      <div className="max-w-[92%] md:max-w-[84%] space-y-1.5 w-full">
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500">
          <Shield size={11} className="text-blue-200" />
          <span className="font-bold uppercase tracking-wider text-white">
            {assistantName || 'DARKYN'}
          </span>
          <span className="tabular-nums">{message.timestamp}</span>
        </div>

        <div className="px-4 py-3.5 md:px-5 md:py-4 rounded-xl rounded-tl-sm bg-black/55 backdrop-blur-lg border border-white/10 space-y-3">
          {message.isStreaming && !message.content ? (
            <NSLoadingDots label="Synthesizing" />
          ) : (
            <>
              <MarkdownRenderer content={message.content} />
              {message.isStreaming && (
                <div className="pt-1">
                  <NSLoadingDots label="Streaming" />
                </div>
              )}
            </>
          )}

          {!message.isStreaming && (
            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-2 py-1 rounded text-[11px] font-mono text-slate-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check size={12} className="text-blue-200" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                {isLastAssistant && onRegenerate && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="px-2 py-1 rounded text-[11px] font-mono text-slate-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={12} />
                    <span>Regenerate</span>
                  </button>
                )}
              </div>

              {onFeedback && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onFeedback(message.feedback === 'up' ? null : 'up')}
                    className={`p-1.5 rounded transition-colors cursor-pointer ${
                      message.feedback === 'up'
                        ? 'text-blue-200 bg-white/10'
                        : 'text-slate-500 hover:text-white'
                    }`}
                    aria-label="Like response"
                  >
                    <ThumbsUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFeedback(message.feedback === 'down' ? null : 'down')}
                    className={`p-1.5 rounded transition-colors cursor-pointer ${
                      message.feedback === 'down'
                        ? 'text-red-400 bg-red-950/40'
                        : 'text-slate-500 hover:text-white'
                    }`}
                    aria-label="Dislike response"
                  >
                    <ThumbsDown size={13} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
