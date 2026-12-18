import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, ChevronRight, LogOut, Menu, Search, Settings, X } from 'lucide-react';
import {
  Conversation,
  Document,
  Memory,
  NavSection,
  NotificationItem,
  Task,
  User,
} from '../../types';
import { NAV_ITEMS } from './Sidebar';

interface TopbarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onOpenMobileMenu: () => void;
  onExitToLanding: () => void;
  user: User;
  notifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  conversations: Conversation[];
  memories: Memory[];
  documents: Document[];
  tasks: Task[];
}

export default function Topbar({
  activeNav,
  onSelectNav,
  onOpenMobileMenu,
  onExitToLanding,
  user,
  notifications,
  onMarkAllNotificationsRead,
  conversations,
  memories,
  documents,
  tasks,
}: TopbarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const currentNavMeta = NAV_ITEMS.find((item) => item.id === activeNav) || NAV_ITEMS[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const items: { id: string; title: string; section: string; nav: NavSection }[] = [];

    NAV_ITEMS.forEach((item) => {
      if (item.label.toLowerCase().includes(q)) {
        items.push({
          id: `nav_${item.id}`,
          title: item.label,
          section: 'Navigation',
          nav: item.id,
        });
      }
    });
    conversations.forEach((c) => {
      if (c.title.toLowerCase().includes(q)) {
        items.push({ id: c.id, title: c.title, section: 'AI Assistant', nav: 'assistant' });
      }
    });
    memories.forEach((m) => {
      if (m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
        items.push({ id: m.id, title: m.title, section: 'Memory Vault', nav: 'memory' });
      }
    });
    documents.forEach((d) => {
      if (d.name.toLowerCase().includes(q)) {
        items.push({ id: d.id, title: d.name, section: 'Knowledge Base', nav: 'knowledge' });
      }
    });
    tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        items.push({ id: t.id, title: t.title, section: 'Task Control', nav: 'tasks' });
      }
    });

    return items.slice(0, 7);
  }, [searchQuery, conversations, memories, documents, tasks]);

  return (
    <header className="sticky top-0 z-30 h-16 px-4 md:px-6 bg-black/65 backdrop-blur-xl border-b border-white/10 flex items-center justify-between gap-4">
      {/* Left: Mobile Trigger + Breadcrumb & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-md bg-black/50 border border-white/10 text-slate-300 hover:text-white cursor-pointer transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono tracking-[0.2em] uppercase text-slate-500">
            <span>NIGHT SHIELD</span>
            <ChevronRight size={11} />
            <span className="text-slate-300">{currentNavMeta.label}</span>
          </div>
          <h1 className="text-sm md:text-base font-sans font-bold tracking-wider uppercase text-white truncate">
            {currentNavMeta.label}
          </h1>
        </div>
      </div>

      {/* Center: Global Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
        <div className="relative flex items-center">
          <Search size={14} className="absolute left-3 text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search conversations, memories, documents, tasks..."
            className="w-full pl-9 pr-8 py-2 rounded-md bg-black/50 border border-white/10 focus:border-white/35 text-xs font-mono text-white placeholder-slate-500 outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 text-slate-500 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {searchOpen && searchQuery.trim() && (
          <div className="absolute left-0 right-0 mt-2 rounded-lg bg-[#05070e]/95 backdrop-blur-xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.95)] overflow-hidden z-40">
            {searchResults.length > 0 ? (
              <div className="divide-y divide-white/10">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectNav(item.nav);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <span className="text-xs text-white truncate pr-3">{item.title}</span>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 shrink-0">
                      {item.section}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-3.5 py-3 text-xs font-mono text-slate-400">
                No matches for "{searchQuery}".
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Notifications + User Menu */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-md bg-black/50 border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell size={15} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#05070e]/95 backdrop-blur-xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.95)] overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                  Alerts
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-[11px] font-mono text-slate-400 hover:text-white cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
              <div className="divide-y divide-white/10 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 space-y-1 ${n.read ? 'opacity-60' : 'bg-white/[0.03]'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-medium ${
                          n.severity === 'warning' ? 'text-red-400' : 'text-white'
                        }`}
                      >
                        {n.title}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">{n.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{n.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-black/50 border border-white/10 hover:border-white/25 transition-colors cursor-pointer"
          >
            <div className="w-6 h-6 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-[10px] font-mono font-bold text-white">
              {user.avatarInitials}
            </div>
            <span className="hidden sm:inline text-xs font-mono text-slate-200 whitespace-nowrap">
              {user.name}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#05070e]/95 backdrop-blur-xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.95)] overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-white/10 space-y-0.5">
                <div className="text-xs font-mono font-bold text-white">{user.name}</div>
                <div className="text-[11px] font-mono text-slate-400">{user.email}</div>
              </div>
              <div className="p-1.5 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectNav('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-md flex items-center gap-2 text-xs font-mono text-slate-200 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
                >
                  <Settings size={13} className="text-slate-400" />
                  <span>System Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onExitToLanding();
                  }}
                  className="w-full px-3 py-2 rounded-md flex items-center gap-2 text-xs font-mono text-red-400 hover:bg-red-950/30 transition-colors cursor-pointer"
                >
                  <LogOut size={13} />
                  <span>Return to Gate</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
