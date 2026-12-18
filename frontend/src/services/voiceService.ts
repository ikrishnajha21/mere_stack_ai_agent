import { VoiceTranscriptEntry } from '../types';
import { readStorage, writeStorage } from './storage';

const TRANSCRIPT_KEY = 'darkyn_voice_transcript_v1';

const SEED_TRANSCRIPT: VoiceTranscriptEntry[] = [
  {
    id: 'vt_1',
    speaker: 'darkyn',
    text: 'Night Shield voice channel standing by. Browser Web Speech capture is ready when microphone permission is granted.',
    timestamp: '19:30',
  },
];

export const voiceService = {
  getTranscript(): VoiceTranscriptEntry[] {
    return readStorage<VoiceTranscriptEntry[]>(TRANSCRIPT_KEY, SEED_TRANSCRIPT);
  },

  saveTranscript(entries: VoiceTranscriptEntry[]): void {
    writeStorage(TRANSCRIPT_KEY, entries);
  },

  clearTranscript(): VoiceTranscriptEntry[] {
    writeStorage(TRANSCRIPT_KEY, SEED_TRANSCRIPT);
    return SEED_TRANSCRIPT;
  },

  generateVoiceReply(spokenText: string): string {
    const lower = spokenText.toLowerCase();
    if (lower.includes('status') || lower.includes('system')) {
      return 'All local prototype modules are active. Conversational intelligence, memory vault, and task control are running in simulated mode.';
    }
    if (lower.includes('task') || lower.includes('schedule')) {
      return 'You have three pending tasks and two action proposals awaiting operator review inside Task Control.';
    }
    if (lower.includes('memory') || lower.includes('remember')) {
      return 'Your Memory Vault currently stores six categorized entries. Open Memory Vault to inspect, pin, or edit any record.';
    }
    if (lower.includes('time') || lower.includes('date')) {
      const now = new Date();
      return `Local system time is ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}.`;
    }
    return `Voice command captured: "${spokenText}". Prototype voice loop processed locally; connect the backend speech pipeline for live reasoning.`;
  },
};
