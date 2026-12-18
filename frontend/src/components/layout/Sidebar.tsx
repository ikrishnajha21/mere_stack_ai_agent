import React from 'react';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  MessageSquare,
  Mic,
  Brain,
  BookOpen,
  Globe,
  CheckSquare,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  X,
} from 'lucide-react';
import { NavSection, User } from '../../types';
import { NS_TRANSITION_FAST } from '../../utils/motion';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: User;
  assistantName: string;
}

export const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
  { id: 'voice', label: 'Voice Command', icon: Mic },
  { id: 'memory', label: 'Memory Vault', icon: Brain },
  { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
  { id: 'web', label: 'Web Intelligence', icon: Globe },
  { id: 'tasks', label: 'Task Control', icon: CheckSquare },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

export default function Sidebar({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  user,
  assistantName,
}: SidebarProps) {
  const handlePick = (id: NavSection) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const renderContent = (isMobileDrawer = false) => {
    const isCollapsed = isMobileDrawer ? false : collapsed;

    return (
      <div className="flex flex-col h-full justify-between bg-black/70 backdrop-blur-xl border-r border-white/10 select-none">
        {/* Top Brand & Nav */}
        <div className="p-3.5 space-y-5">
          {/* NIGHT SHIELD Brand Lockup */}
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/10">
            <div
              className={`flex items-center gap-2.5 min-w-0 ${
                isCollapsed ? 'justify-center w-full' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-md bg-white/5 border border-white/15 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(255,255,255,0.08)]">
                <Shield size={15} className="text-white" />
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <div className="text-[12px] font-sans font-black tracking-[0.06em] uppercase text-white whitespace-nowrap truncate">
                    PROJECT {assistantName || 'DARKYN'}
                  </div>
                  <div className="text-[9.5px] font-mono font-light tracking-[0.35em] text-slate-400 uppercase whitespace-nowrap">
                    NIGHT SHIELD
                  </div>
                </div>
              )}
            </div>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                aria-label="Close navigation menu"
              >
                <X size={16} />
              </button>
            ) : (
              !isCollapsed && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer shrink-0"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose size={15} />
                </button>
              )
            )}
          </div>

          {isCollapsed && !isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-full flex items-center justify-center p-2 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={15} />
            </button>
          )}

          {/* Primary Navigation */}
          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePick(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={`relative w-full flex items-center ${
                    isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } py-2.5 rounded-md text-xs font-mono tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-white font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={isMobileDrawer ? 'ns-nav-active-mobile' : 'ns-nav-active-desktop'}
                      transition={NS_TRANSITION_FAST}
                      className="absolute inset-0 rounded-md bg-white/10 border border-white/25 shadow-[0_0_20px_rgba(147,197,253,0.1)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <Icon
                      size={15}
                      className={`shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && isActive && (
                    <span className="relative z-10 w-1.5 h-1.5 rounded-full bg-blue-200 shrink-0" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Operator Profile */}
        <div className="p-3.5 border-t border-white/10">
          <button
            type="button"
            onClick={() => handlePick('settings')}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center' : 'gap-2.5 px-2'
            } py-1.5 rounded-md hover:bg-white/5 transition-colors cursor-pointer text-left`}
            title={`${user.name} · ${user.role}`}
          >
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-[11px] font-mono font-bold text-white shrink-0">
              {user.avatarInitials}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-mono font-semibold text-white truncate">
                  {user.name}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate uppercase tracking-wider">
                  {user.role}
                </div>
              </div>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#020205]/80 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{renderContent(true)}</div>
        </div>
      )}
    </>
  );
}
