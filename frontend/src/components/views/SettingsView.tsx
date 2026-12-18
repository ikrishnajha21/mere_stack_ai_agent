import React, { useState } from 'react';
import {
  Check,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
  Volume2,
} from 'lucide-react';
import { AssistantSettings } from '../../types';
import { NSButton, NSCard, NSPageHeader } from '../shared/NightShieldUI';

interface SettingsViewProps {
  settings: AssistantSettings;
  onUpdateSettings: (next: AssistantSettings) => void;
  onResetSettings: () => void;
  onClearAllConversations: () => void;
}

export default function SettingsView({
  settings,
  onUpdateSettings,
  onResetSettings,
  onClearAllConversations,
}: SettingsViewProps) {
  const [savedToast, setSavedToast] = useState(false);

  const commit = (next: AssistantSettings) => {
    onUpdateSettings(next);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <NSPageHeader
        title="System Settings"
        subtitle="Preferences persist in browser storage and apply immediately."
        action={
          <div className="flex items-center gap-3">
            {savedToast && (
              <span className="text-xs font-mono text-blue-200 flex items-center gap-1">
                <Check size={13} /> Saved
              </span>
            )}
            <NSButton variant="secondary" size="sm" onClick={onResetSettings}>
              <RotateCcw size={13} />
              <span>Reset Defaults</span>
            </NSButton>
          </div>
        }
      />

      {/* General Settings */}
      <NSCard className="p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white flex items-center gap-2">
          <Sliders size={14} className="text-blue-200" />
          General
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Assistant Name</span>
            <input
              type="text"
              value={settings.general.assistantName}
              onChange={(e) =>
                commit({
                  ...settings,
                  general: { ...settings.general, assistantName: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Personality</span>
            <select
              value={settings.general.personality}
              onChange={(e) =>
                commit({
                  ...settings,
                  general: {
                    ...settings.general,
                    personality: e.target.value as AssistantSettings['general']['personality'],
                  },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              <option value="Analytical & Direct">Analytical & Direct</option>
              <option value="Tactical & Concise">Tactical & Concise</option>
              <option value="Warm & Socratic">Warm & Socratic</option>
              <option value="Executive Strategist">Executive Strategist</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Response Style</span>
            <select
              value={settings.general.responseStyle}
              onChange={(e) =>
                commit({
                  ...settings,
                  general: {
                    ...settings.general,
                    responseStyle: e.target.value as AssistantSettings['general']['responseStyle'],
                  },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              <option value="Balanced">Balanced</option>
              <option value="Concise">Concise</option>
              <option value="Detailed">Detailed</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Preferred Language</span>
            <select
              value={settings.general.preferredLanguage}
              onChange={(e) =>
                commit({
                  ...settings,
                  general: { ...settings.general, preferredLanguage: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              <option value="English (US)">English (US)</option>
              <option value="English (UK)">English (UK)</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
              <option value="German">German</option>
            </select>
          </label>
        </div>
      </NSCard>

      {/* Voice Settings */}
      <NSCard className="p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white flex items-center gap-2">
          <Volume2 size={14} className="text-blue-200" />
          Voice
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Voice Language</span>
            <select
              value={settings.voice.language}
              onChange={(e) =>
                commit({
                  ...settings,
                  voice: { ...settings.voice, language: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="es-ES">Spanish</option>
              <option value="fr-FR">French</option>
              <option value="de-DE">German</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Voice Profile</span>
            <input
              type="text"
              value={settings.voice.voiceName}
              onChange={(e) =>
                commit({
                  ...settings,
                  voice: { ...settings.voice, voiceName: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 text-xs text-white outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-mono text-slate-400">
              <span>Speech Rate</span>
              <span className="text-white">{settings.voice.speechRate.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.1"
              value={settings.voice.speechRate}
              onChange={(e) =>
                commit({
                  ...settings,
                  voice: { ...settings.voice, speechRate: parseFloat(e.target.value) },
                })
              }
              className="w-full accent-white cursor-pointer"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-mono text-slate-400">
              <span>Volume</span>
              <span className="text-white">{Math.round(settings.voice.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={settings.voice.volume}
              onChange={(e) =>
                commit({
                  ...settings,
                  voice: { ...settings.voice, volume: parseFloat(e.target.value) },
                })
              }
              className="w-full accent-white cursor-pointer"
            />
          </label>
        </div>
      </NSCard>

      {/* Appearance */}
      <NSCard className="p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white flex items-center gap-2">
          <Palette size={14} className="text-blue-200" />
          Appearance
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Atmosphere Surface</span>
            <select
              value={settings.appearance.darkTheme}
              onChange={(e) =>
                commit({
                  ...settings,
                  appearance: {
                    ...settings.appearance,
                    darkTheme: e.target.value as AssistantSettings['appearance']['darkTheme'],
                  },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              <option value="Night Shield Void">Night Shield Void</option>
              <option value="Deep Navy">Deep Navy</option>
              <option value="Obsidian Glass">Obsidian Glass</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Accent Tone</span>
            <select
              value={settings.appearance.accentColor}
              onChange={(e) =>
                commit({
                  ...settings,
                  appearance: {
                    ...settings.appearance,
                    accentColor: e.target.value as AssistantSettings['appearance']['accentColor'],
                  },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              <option value="Ice Blue">Ice Blue</option>
              <option value="Pure White">Pure White</option>
              <option value="Subtle Red">Subtle Red</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Interface Density</span>
            <select
              value={settings.appearance.density}
              onChange={(e) =>
                commit({
                  ...settings,
                  appearance: {
                    ...settings.appearance,
                    density: e.target.value as AssistantSettings['appearance']['density'],
                  },
                })
              }
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              <option value="Compact">Compact</option>
              <option value="Comfortable">Comfortable</option>
              <option value="Spacious">Spacious</option>
            </select>
          </label>
        </div>
      </NSCard>

      {/* Privacy & Permissions */}
      <NSCard className="p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white flex items-center gap-2">
          <Shield size={14} className="text-blue-200" />
          Privacy & Permissions
        </h3>

        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 rounded-lg bg-black/55 border border-white/10 cursor-pointer">
            <div>
              <div className="text-xs font-medium text-white">Auto-Save Memory Insights</div>
              <div className="text-[11px] text-slate-400">
                Allow local session insights to be suggested for Memory Vault storage.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.privacy.autoSaveMemory}
              onChange={(e) =>
                commit({
                  ...settings,
                  privacy: { ...settings.privacy, autoSaveMemory: e.target.checked },
                })
              }
              className="accent-white w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg bg-black/55 border border-white/10 cursor-pointer">
            <div>
              <div className="text-xs font-medium text-white">
                Require Explicit Action Approval
              </div>
              <div className="text-[11px] text-slate-400">
                Present confirmation controls inside Task Control before any agent action runs.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.privacy.requireActionApproval}
              onChange={(e) =>
                commit({
                  ...settings,
                  privacy: { ...settings.privacy, requireActionApproval: e.target.checked },
                })
              }
              className="accent-white w-4 h-4"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="text-xs text-slate-400">
              Clear stored local conversation threads.
            </div>
            <NSButton variant="danger" size="sm" onClick={onClearAllConversations}>
              <Trash2 size={13} />
              <span>Clear Conversations</span>
            </NSButton>
          </div>
        </div>
      </NSCard>
    </div>
  );
}
