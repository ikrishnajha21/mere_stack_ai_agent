import { ActivityFeedItem, AssistantSettings, NotificationItem, User } from '../types';
import { readStorage, writeStorage } from './storage';

const SETTINGS_KEY = 'darkyn_settings_v1';

export const DEFAULT_USER: User = {
  id: 'op_01',
  name: 'Operator',
  role: 'System Commander',
  email: 'operator@darkyn.local',
  clearance: 'Night Shield · Local Prototype',
  avatarInitials: 'OP',
};

export const DEFAULT_SETTINGS: AssistantSettings = {
  general: {
    assistantName: 'DARKYN',
    personality: 'Analytical & Direct',
    responseStyle: 'Balanced',
    preferredLanguage: 'English (US)',
  },
  voice: {
    voiceName: 'System Default',
    speechRate: 1.0,
    volume: 0.9,
    language: 'en-US',
  },
  appearance: {
    darkTheme: 'Night Shield Void',
    accentColor: 'Ice Blue',
    density: 'Comfortable',
  },
  privacy: {
    autoSaveMemory: true,
    requireActionApproval: true,
    localOnlySimulation: true,
    telemetryRetentionDays: 30,
  },
};

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const INITIAL_ACTIVITY: ActivityFeedItem[] = [];

const VALID_THEMES = new Set(['Night Shield Void', 'Deep Navy', 'Obsidian Glass']);
const VALID_ACCENTS = new Set(['Ice Blue', 'Pure White', 'Subtle Red']);

export const settingsService = {
  getSettings(): AssistantSettings {
    const stored = readStorage<AssistantSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
    const theme = VALID_THEMES.has(stored?.appearance?.darkTheme)
      ? stored.appearance.darkTheme
      : DEFAULT_SETTINGS.appearance.darkTheme;
    const accent = VALID_ACCENTS.has(stored?.appearance?.accentColor)
      ? stored.appearance.accentColor
      : DEFAULT_SETTINGS.appearance.accentColor;

    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      general: { ...DEFAULT_SETTINGS.general, ...stored?.general },
      voice: { ...DEFAULT_SETTINGS.voice, ...stored?.voice },
      appearance: {
        ...DEFAULT_SETTINGS.appearance,
        ...stored?.appearance,
        darkTheme: theme,
        accentColor: accent,
      },
      privacy: { ...DEFAULT_SETTINGS.privacy, ...stored?.privacy },
    };
  },

  saveSettings(settings: AssistantSettings): void {
    writeStorage(SETTINGS_KEY, settings);
  },

  resetSettings(): AssistantSettings {
    writeStorage(SETTINGS_KEY, DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  },
};
