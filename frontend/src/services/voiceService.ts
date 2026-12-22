import { VoiceTranscriptEntry } from '../types';
import { readStorage, writeStorage } from './storage';

const TRANSCRIPT_KEY = 'darkyn_voice_transcript_v1';

export const voiceService = {
  getTranscript(): VoiceTranscriptEntry[] {
    return readStorage<VoiceTranscriptEntry[]>(TRANSCRIPT_KEY, []);
  },

  saveTranscript(entries: VoiceTranscriptEntry[]): void {
    writeStorage(TRANSCRIPT_KEY, entries);
  },

  clearTranscript(): VoiceTranscriptEntry[] {
    writeStorage(TRANSCRIPT_KEY, []);
    return [];
  },
};
