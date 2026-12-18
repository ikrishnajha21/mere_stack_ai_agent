import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckSquare,
  Globe,
  MessageSquare,
  Mic,
} from 'lucide-react';
import { ActivityFeedItem, Conversation, NavSection } from '../../types';
import DarkynOrb from '../shared/DarkynOrb';
import { NSButton, NSCard } from '../shared/NightShieldUI';
import { cardEntranceVariants, listItemVariants } from '../../utils/motion';

interface OverviewViewProps {
  assistantName: string;
  conversations: Conversation[];
  activityFeed: ActivityFeedItem[];
  onNavigate: (nav: NavSection) => void;
}

const QUICK_ACCESS: {
  label: string;
  nav: NavSection;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { label: 'AI Assistant', nav: 'assistant', icon: MessageSquare },
  { label: 'Voice Command', nav: 'voice', icon: Mic },
  { label: 'Memory Vault', nav: 'memory', icon: Brain },
  { label: 'Knowledge Base', nav: 'knowledge', icon: BookOpen },
  { label: 'Web Intelligence', nav: 'web', icon: Globe },
  { label: 'Task Control', nav: 'tasks', icon: CheckSquare },
];

export default function OverviewView({
  assistantName,
  conversations,
  activityFeed,
  onNavigate,
}: OverviewViewProps) {
  const recentItems =
    activityFeed.length > 0
      ? activityFeed.slice(0, 4).map((item) => ({
          id: item.id,
          title: item.title,
          meta: item.category,
          time: item.timestamp,
          nav: 'assistant' as NavSection,
        }))
      : conversations.slice(0, 3).map((conv) => ({
          id: conv.id,
          title: conv.title,
          meta: conv.category,
          time: conv.updatedAt,
          nav: 'assistant' as NavSection,
        }));

  return (
    <div className="space-y-8 py-2 max-w-5xl mx-auto">
      {/* Central DARKYN AI Identity Hero */}
      <motion.section
        variants={cardEntranceVariants}
        initial="initial"
        animate="animate"
      >
        <NSCard className="p-8 md:p-12 flex flex-col items-center text-center relative overflow-hidden">
          <div className="mb-6">
            <DarkynOrb state="idle" size="md" label={`${assistantName || 'DARKYN'} ONLINE`} />
          </div>

          <p className="text-[11px] font-mono tracking-[0.35em] uppercase text-slate-400 mb-2">
            GOOD EVENING, OPERATOR
          </p>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-sans font-black tracking-[-0.04em] uppercase animate-metallic-shimmer leading-none">
            PROJECT {assistantName || 'DARKYN'}
          </h2>

          <div className="flex items-center gap-3 mt-3 mb-6">
            <div className="h-[1px] w-8 sm:w-14 bg-gradient-to-r from-transparent to-white/30" />
            <span className="text-[10px] sm:text-xs font-mono font-light tracking-[0.55em] mr-[-0.55em] uppercase text-white/80">
              NIGHT SHIELD
            </span>
            <div className="h-[1px] w-8 sm:w-14 bg-gradient-to-l from-transparent to-white/30" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <NSButton variant="primary" onClick={() => onNavigate('assistant')}>
              <span>Start Conversation</span>
              <ArrowRight size={14} />
            </NSButton>
            <NSButton variant="secondary" onClick={() => onNavigate('voice')}>
              <Mic size={14} />
              <span>Activate Voice Mode</span>
            </NSButton>
          </div>
        </NSCard>
      </motion.section>

      {/* Clean Quick Access */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-mono tracking-[0.25em] uppercase text-slate-400 px-1">
          Quick Access
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {QUICK_ACCESS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.nav}
                type="button"
                variants={listItemVariants}
                initial="initial"
                animate="animate"
                transition={{ delay: idx * 0.03 }}
                onClick={() => onNavigate(item.nav)}
                className="p-4 rounded-xl bg-black/55 backdrop-blur-lg border border-white/10 hover:border-white/30 hover:bg-white/[0.06] transition-all duration-200 flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer group"
              >
                <Icon
                  size={18}
                  className="text-slate-300 group-hover:text-white group-hover:scale-110 transition-all duration-200"
                />
                <span className="text-[11px] font-mono tracking-wider uppercase text-slate-300 group-hover:text-white">
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Recent Activity — rendered only when real session/conversation data exists */}
      {recentItems.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-[11px] font-mono tracking-[0.25em] uppercase text-slate-400 px-1">
            Recent Sessions & Activity
          </h3>
          <NSCard className="divide-y divide-white/10">
            {recentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.nav)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white truncate">{item.title}</div>
                  <div className="text-[11px] font-mono text-slate-500">{item.meta}</div>
                </div>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                  {item.time}
                </span>
              </button>
            ))}
          </NSCard>
        </section>
      )}
    </div>
  );
}
