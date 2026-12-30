import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

// Persistent atmospheric layer & preserved landing components
import NightShieldAtmosphere from './components/layout/NightShieldAtmosphere';
import BatmanFaceSilhouette from './components/atmosphere/BatmanFaceSilhouette';
import AudioController from './components/atmosphere/AudioController';
import { darkynAudio } from './utils/audio';

// DARKYN — NIGHT SHIELD Command Centre shell & views
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import OverviewView from './components/views/OverviewView';
import AssistantView from './components/views/AssistantView';
import VoiceView from './components/views/VoiceView';
import MemoryView from './components/views/MemoryView';
import KnowledgeView from './components/views/KnowledgeView';
import WebIntelView from './components/views/WebIntelView';
import TaskControlView from './components/views/TaskControlView';
import SettingsView from './components/views/SettingsView';

// Domain types & local-only service abstractions
import {
  ActivityFeedItem,
  AssistantSettings,
  Conversation,
  Document,
  Memory,
  NavSection,
  NotificationItem,
  Task,
} from './types';
import { conversationService } from './services/conversationService';
import { memoryService } from './services/memoryService';
import { documentService } from './services/documentService';
import { taskService } from './services/taskService';
import {
  DEFAULT_USER,
  INITIAL_ACTIVITY,
  INITIAL_NOTIFICATIONS,
  settingsService,
} from './services/settingsService';
import { pageTransitionVariants } from './utils/motion';

export default function App() {
  // Landing vs Command Centre Workspace
  const [screen, setScreen] = useState<'LANDING' | 'WORKSPACE'>('LANDING');
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Landing cowl parallax & shared storm state
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [isLightningActive, setIsLightningActive] = useState(false);
  const [flashIntensity, setFlashIntensity] = useState(0);

  // Conversations and tasks load from the backend; settings and documents remain browser-local.
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationLoadError, setConversationLoadError] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [documents, setDocuments] = useState<Document[]>(() =>
    documentService.listDocuments()
  );
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskLoadError, setTaskLoadError] = useState<string | null>(null);
  const [settings, setSettings] = useState<AssistantSettings>(() =>
    settingsService.getSettings()
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [activityFeed, setActivityFeed] = useState<ActivityFeedItem[]>(INITIAL_ACTIVITY);

  useEffect(() => {
    let active = true;
    conversationService
      .listConversations()
      .then((loaded) => {
        if (!active) return;
        setConversations((current) => {
          const currentById = new Map<string, Conversation>();
          current.forEach((conversation) => currentById.set(conversation.id, conversation));
          return [
            ...current.filter((conversation) => !loaded.some((item) => item.id === conversation.id)),
            ...loaded.map((conversation) => {
              const existing = currentById.get(conversation.id);
              return existing?.messages.length ? existing : conversation;
            }),
          ];
        });
        setConversationLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setConversationLoadError(
          error instanceof Error ? error.message : 'Unable to load conversations.'
        );
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    taskService
      .listTasks()
      .then((loaded) => {
        if (!active) return;
        setTasks(loaded);
        setTaskLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setTaskLoadError(error instanceof Error ? error.message : 'Unable to load tasks.');
      });
    return () => {
      active = false;
    };
  }, []);

  // Smooth mouse parallax damping for Landing cowl
  useEffect(() => {
    if (screen !== 'LANDING') return;
    let animId: number;
    const lerp = () => {
      setParallax((prev) => ({
        x: prev.x + (coords.x - prev.x) * 0.1,
        y: prev.y + (coords.y - prev.y) * 0.1,
      }));
      animId = requestAnimationFrame(lerp);
    };
    animId = requestAnimationFrame(lerp);
    return () => cancelAnimationFrame(animId);
  }, [coords, screen]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (screen !== 'LANDING') return;
    const x = (e.clientX / window.innerWidth) * 2 - 1;
    const y = (e.clientY / window.innerHeight) * 2 - 1;
    setCoords({ x, y });
  };

  const handleMouseLeave = () => {
    setCoords({ x: 0, y: 0 });
  };

  const triggerManualLightning = () => {
    if (isLightningActive) return;
    setIsLightningActive(true);
    darkynAudio.triggerThunder();
    window.setTimeout(() => {
      setIsLightningActive(false);
    }, 550);
  };

  const handleLogActivity = (title: string, category: string) => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setActivityFeed((prev) => [
      {
        id: `actf_${Date.now()}`,
        title,
        category,
        timestamp,
        type: 'chat',
      },
      ...prev.slice(0, 9),
    ]);
  };

  const handleUpdateSettings = (next: AssistantSettings) => {
    setSettings(next);
    settingsService.saveSettings(next);
  };

  const handleConversationsChange = (updated: Conversation[]) => {
    setConversations(updated);
    setConversationLoadError(null);
  };

  const handleClearAllConversations = async () => {
    try {
      await Promise.all(
        conversations.map((conversation) => conversationService.deleteConversation(conversation.id))
      );
      setConversations([]);
      setConversationLoadError(null);
      handleLogActivity('Deleted all conversation threads', 'System Settings');
    } catch (error) {
      const deleteError = error instanceof Error ? error.message : 'Unable to delete all conversations.';
      try {
        setConversations(await conversationService.listConversations());
        setConversationLoadError(deleteError);
      } catch {
        setConversationLoadError(`${deleteError} The conversation list could not be refreshed.`);
      }
    }
  };

  // Workspace density padding helper
  const densityPadding =
    settings.appearance.density === 'Compact'
      ? 'p-4 md:p-5'
      : settings.appearance.density === 'Spacious'
      ? 'p-6 md:p-8'
      : 'p-5 md:p-6';

  // Unified Night Shield surface tint (keeps rain/skyline visible underneath)
  const workspaceSurfaceTint =
    settings.appearance.darkTheme === 'Deep Navy'
      ? 'rgba(8, 15, 30, 0.24)'
      : settings.appearance.darkTheme === 'Obsidian Glass'
      ? 'rgba(0, 0, 0, 0.26)'
      : 'rgba(2, 2, 5, 0.14)';

  const accentAmbient =
    settings.appearance.accentColor === 'Subtle Red'
      ? 'rgba(220, 38, 38, 0.05)'
      : settings.appearance.accentColor === 'Pure White'
      ? 'rgba(255, 255, 255, 0.04)'
      : 'rgba(147, 197, 253, 0.06)';

  return (
    <div className="min-h-screen bg-[#020205] text-white relative overflow-x-hidden">
      {/* Persistent Storm, Rain, Fog, Lightning & Parallax Gotham Skyline */}
      <NightShieldAtmosphere
        isLightningActive={isLightningActive}
        flashIntensity={flashIntensity}
        onLightningTriggered={triggerManualLightning}
        onLightningFlashIntensity={setFlashIntensity}
        dimmedForWorkspace={screen === 'WORKSPACE'}
      />

      <AnimatePresence mode="wait">
        {screen === 'LANDING' ? (
          <motion.div
            key="landing-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="select-none relative z-30 w-full h-full min-h-screen overflow-x-hidden p-3 md:p-6 border-4 border-[#1a1a2e]"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            id="project-darkyn-frontpage"
          >
            {/* Core Landing Hero */}
            <div className="relative z-30 max-w-7xl mx-auto flex flex-col justify-center min-h-screen py-4 px-2">
              <main
                className="flex-1 flex flex-col items-center justify-center relative my-2 animate-fade-in"
                id="landing-page-stage"
              >
                <div className="flex flex-col items-center justify-center w-full max-w-4xl gap-1 sm:gap-2">
                  <div className="w-full flex justify-center items-center pointer-events-auto">
                    <BatmanFaceSilhouette
                      mouseX={parallax.x}
                      mouseY={parallax.y}
                      lightningFlashActive={isLightningActive}
                      lightningFlashIntensity={flashIntensity}
                    />
                  </div>

                  {/* Integrated Title Card */}
                  <div className="w-full flex flex-col items-center justify-center pointer-events-auto z-30 mt-[-45px] sm:mt-[-70px] md:mt-[-85px] lg:mt-[-100px] xl:mt-[-115px] space-y-4">
                    <div
                      className="flex flex-col items-center justify-center p-5 md:p-6 bg-black/65 backdrop-blur-lg border border-white/5 rounded-xl select-none pointer-events-none relative max-w-lg mx-auto shadow-[0_0_80px_rgba(0,0,0,0.95)] transition-all duration-300"
                      style={{
                        boxShadow: isLightningActive
                          ? `0 0 80px rgba(0,0,0,0.95), 0 0 ${25 + flashIntensity * 35}px rgba(255, 255, 255, ${0.05 + flashIntensity * 0.15})`
                          : '0 0 80px rgba(0,0,0,0.95)',
                      }}
                    >
                      <h2
                        className="text-4xl sm:text-5xl md:text-6xl font-sans font-black tracking-[-0.04em] uppercase mb-0 text-center leading-none animate-metallic-shimmer select-none"
                        style={{
                          filter: `drop-shadow(0 0 ${12 + flashIntensity * 25}px rgba(255, 255, 255, ${0.15 + flashIntensity * 0.5}))`,
                        }}
                      >
                        PROJECT DARKYN
                      </h2>

                      <div className="flex items-center gap-4 mt-2.5 justify-center w-full">
                        <div className="h-[1px] w-8 sm:w-16 bg-gradient-to-r from-transparent to-white/30" />
                        <h3 className="text-xs sm:text-sm font-mono font-light tracking-[0.7em] mr-[-0.7em] uppercase text-white select-none animate-glitch-subtle border-y border-white/10 py-1.5 px-3 backdrop-blur-sm bg-white/5">
                          NIGHT SHIELD
                        </h3>
                        <div className="h-[1px] w-8 sm:w-16 bg-gradient-to-l from-transparent to-white/30" />
                      </div>
                    </div>

                    {/* Gate Button -> Enters NIGHT SHIELD Command Centre */}
                    <div className="flex flex-col items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          darkynAudio.triggerBeep(1400, 0.05);
                          darkynAudio.triggerSubPulse();
                          setScreen('WORKSPACE');
                          setActiveNav('overview');
                        }}
                        className="px-8 py-3.5 bg-white text-black hover:bg-transparent hover:text-white rounded-md font-mono font-bold text-xs uppercase tracking-[0.2em] border border-white transition-all duration-300 cursor-pointer shadow-[0_0_30px_rgba(255,255,255,0.25)] flex items-center gap-2 hover:scale-105 active:scale-95"
                        id="gate-enter-darkyn"
                      >
                        <span>ENTER THE SHADOW NETWORK</span>
                        <ArrowRight size={14} className="animate-pulse" />
                      </button>
                      <span className="text-[10px] sm:text-xs font-mono font-bold tracking-[0.4em] text-white/40 uppercase mt-1">
                        PERSONAL INTELLIGENCE COMMAND CENTRE
                      </span>
                    </div>
                  </div>
                </div>
              </main>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="workspace-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen flex relative z-30 overflow-x-hidden"
            style={{ backgroundColor: workspaceSurfaceTint }}
          >
            {/* Subtle Atmospheric Accent Wash */}
            <div
              className="fixed inset-0 pointer-events-none z-0"
              style={{
                background: `radial-gradient(circle at 22% 12%, ${accentAmbient} 0%, transparent 50%), radial-gradient(circle at 82% 85%, rgba(8, 15, 30, 0.32) 0%, transparent 55%)`,
              }}
            />

            {/* Collapsible Left Navigation Sidebar */}
            <Sidebar
              activeNav={activeNav}
              onSelectNav={setActiveNav}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              mobileOpen={mobileMenuOpen}
              onCloseMobile={() => setMobileMenuOpen(false)}
              user={DEFAULT_USER}
              assistantName={settings.general.assistantName}
            />

            {/* Main Content Shell */}
            <div className="flex-1 flex flex-col min-w-0 relative z-10">
              <Topbar
                activeNav={activeNav}
                onSelectNav={setActiveNav}
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
                onExitToLanding={() => setScreen('LANDING')}
                user={DEFAULT_USER}
                notifications={notifications}
                onMarkAllNotificationsRead={() =>
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                }
                conversations={conversations}
                memories={memories}
                documents={documents}
                tasks={tasks}
              />

              {conversationLoadError && (
                <div
                  role="alert"
                  className="mx-5 mt-4 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-xs font-mono text-red-300"
                >
                  {conversationLoadError}
                </div>
              )}
              {taskLoadError && (
                <div
                  role="alert"
                  className="mx-5 mt-4 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-xs font-mono text-red-300"
                >
                  {taskLoadError}
                </div>
              )}

              <main className={`flex-1 ${densityPadding} max-w-[1440px] w-full mx-auto`}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeNav}
                    variants={pageTransitionVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    {activeNav === 'overview' && (
                      <OverviewView
                        assistantName={settings.general.assistantName}
                        conversations={conversations}
                        activityFeed={activityFeed}
                        onNavigate={setActiveNav}
                      />
                    )}

                    {activeNav === 'assistant' && (
                      <AssistantView
                        assistantName={settings.general.assistantName}
                        conversations={conversations}
                        onConversationsChange={handleConversationsChange}
                        onLogActivity={handleLogActivity}
                      />
                    )}

                    {activeNav === 'voice' && (
                      <VoiceView
                        assistantName={settings.general.assistantName}
                        voiceSettings={settings.voice}
                        conversations={conversations}
                        onConversationsChange={handleConversationsChange}
                        onUpdateVoiceSettings={(patch) =>
                          handleUpdateSettings({
                            ...settings,
                            voice: { ...settings.voice, ...patch },
                          })
                        }
                        onLogActivity={handleLogActivity}
                      />
                    )}

                    {activeNav === 'memory' && (
                      <MemoryView
                        memories={memories}
                        onMemoriesChange={setMemories}
                        onLogActivity={handleLogActivity}
                      />
                    )}

                    {activeNav === 'knowledge' && (
                      <KnowledgeView
                        assistantName={settings.general.assistantName}
                        documents={documents}
                        onDocumentsChange={setDocuments}
                        onLogActivity={handleLogActivity}
                      />
                    )}

                    {activeNav === 'web' && (
                      <WebIntelView onLogActivity={handleLogActivity} />
                    )}

                    {activeNav === 'tasks' && (
                      <TaskControlView
                        assistantName={settings.general.assistantName}
                        tasks={tasks}
                        onTasksChange={(updated) => {
                          setTasks(updated);
                          setTaskLoadError(null);
                        }}
                        requireApproval={settings.privacy.requireActionApproval}
                        onLogActivity={handleLogActivity}
                      />
                    )}

                    {activeNav === 'settings' && (
                      <SettingsView
                        settings={settings}
                        onUpdateSettings={handleUpdateSettings}
                        onResetSettings={() => setSettings(settingsService.resetSettings())}
                        onClearAllConversations={handleClearAllConversations}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </main>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Audio Controller */}
      <AudioController />
    </div>
  );
}
