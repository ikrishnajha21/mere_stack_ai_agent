import { useCallback, useEffect, useRef, useState } from 'react';
import { VoiceState } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export type MicPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface UseVoiceAssistantOptions {
  language: string;
  voiceName: string;
  speechRate: number;
  volume: number;
  onFinalTranscript?: (text: string) => void;
}

export function useVoiceAssistant({
  language,
  voiceName,
  speechRate,
  volume,
  onFinalTranscript,
}: UseVoiceAssistantOptions) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<MicPermissionState>('prompt');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const permissionStreamRef = useRef<MediaStream | null>(null);
  const startingRef = useRef(false);
  const mountedRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  const win = typeof window !== 'undefined' ? (window as WindowWithSpeech) : undefined;
  const isRecognitionSupported = Boolean(win?.SpeechRecognition || win?.webkitSpeechRecognition);
  const isSynthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    let active = true;
    let permissionStatus: PermissionStatus | undefined;

    if (!isRecognitionSupported) {
      setPermissionState('unsupported');
    } else if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          if (!active) return;
          permissionStatus = status;
          setPermissionState(status.state as MicPermissionState);
          status.onchange = () => {
            if (active) setPermissionState(status.state as MicPermissionState);
          };
        })
        .catch(() => {
          if (active) setPermissionState('prompt');
        });
    }
    return () => {
      active = false;
      if (permissionStatus) permissionStatus.onchange = null;
    };
  }, [isRecognitionSupported]);

  useEffect(() => {
    if (!isSynthesisSupported) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, [isSynthesisSupported]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (error) {
          console.error('Unable to abort speech recognition during cleanup:', error);
        }
      }
      permissionStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (isSynthesisSupported) {
        utteranceRef.current = null;
        window.speechSynthesis.cancel();
      }
    };
  }, [isSynthesisSupported]);

  const stopListening = useCallback(() => {
    permissionStreamRef.current?.getTracks().forEach((track) => track.stop());
    permissionStreamRef.current = null;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setVoiceState('error');
        setErrorMessage('Unable to stop speech recognition.');
      }
    }
  }, []);

  const startListening = useCallback(async () => {
    if (startingRef.current) return;
    setErrorMessage(null);
    setInterimTranscript('');
    if (isSynthesisSupported) {
      window.speechSynthesis.cancel();
      utteranceRef.current = null;
      setIsSpeaking(false);
    }

    if (!win) return;
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setPermissionState('unsupported');
      setVoiceState('error');
      setErrorMessage(
        'Browser SpeechRecognition is not supported in this browser. Use the quick voice prompts below.'
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceState('error');
      setErrorMessage(
        'Microphone access is unavailable. Use a supported browser in a secure context or enter text instead.'
      );
      return;
    }

    startingRef.current = true;
    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      permissionStreamRef.current?.getTracks().forEach((track) => track.stop());
      permissionStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        permissionStreamRef.current.getTracks().forEach((track) => track.stop());
        permissionStreamRef.current = null;
        return;
      }

      const recognition = new RecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language || 'en-US';

      let capturedFinal = '';

      recognition.onstart = () => {
        if (!mountedRef.current) return;
        setPermissionState('granted');
        setVoiceState('listening');
      };

      recognition.onresult = (event) => {
        if (!mountedRef.current) return;
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            capturedFinal += `${text} `;
          } else {
            interim += text;
          }
        }
        setInterimTranscript((capturedFinal + interim).trim());
      };

      recognition.onerror = (event) => {
        permissionStreamRef.current?.getTracks().forEach((track) => track.stop());
        permissionStreamRef.current = null;
        if (!mountedRef.current) return;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setPermissionState('denied');
          setErrorMessage('Microphone permission was denied. Enable access in your browser settings or enter text instead.');
        } else if (event.error === 'no-speech') {
          setErrorMessage('No speech detected before timeout. Click Start Listening to try again.');
        } else if (event.error === 'audio-capture') {
          setErrorMessage('No usable microphone was found. Connect a microphone or enter text instead.');
        } else if (event.error === 'network') {
          setErrorMessage('The browser speech service is unavailable. Try again or enter text instead.');
        } else if (event.error === 'aborted') {
          return;
        } else {
          setErrorMessage(`Speech capture error: ${event.error}.`);
        }
        setVoiceState('error');
      };

      recognition.onend = () => {
        permissionStreamRef.current?.getTracks().forEach((track) => track.stop());
        permissionStreamRef.current = null;
        if (recognitionRef.current === recognition) recognitionRef.current = null;
        if (!mountedRef.current) return;
        const finalClean = capturedFinal.trim();
        if (finalClean) {
          setVoiceState('idle');
          onFinalRef.current?.(finalClean);
        } else {
          setVoiceState((prev) => (prev === 'error' ? 'error' : 'idle'));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      permissionStreamRef.current?.getTracks().forEach((track) => track.stop());
      permissionStreamRef.current = null;
      if (!mountedRef.current) return;
      setVoiceState('error');
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        setPermissionState('denied');
        setErrorMessage('Microphone permission was denied. Enable access in your browser settings or enter text instead.');
      } else if (error instanceof DOMException && error.name === 'NotFoundError') {
        setErrorMessage('No microphone was found. Connect a microphone or enter text instead.');
      } else {
        setErrorMessage('Unable to start browser speech recognition. Check microphone access and try again.');
      }
    } finally {
      startingRef.current = false;
    }
  }, [isSynthesisSupported, language, win]);

  const stopSpeaking = useCallback(() => {
    if (isSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setIsSpeaking(false);
    setVoiceState('idle');
  }, [isSynthesisSupported]);

  const speak = useCallback(
    (text: string) => {
      if (!isSynthesisSupported) {
        setVoiceState('error');
        setErrorMessage('Speech synthesis is not supported in this browser.');
        return;
      }

      const cleanText = text.trim();
      if (!cleanText) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = language || 'en-US';
      utterance.rate = speechRate;
      utterance.volume = volume;

      if (voiceName && voiceName !== 'System Default') {
        const match = availableVoices.find((v) => v.name === voiceName);
        if (!match) {
          setVoiceState('error');
          setIsSpeaking(false);
          setErrorMessage(`The selected speech voice "${voiceName}" is unavailable. Choose another voice.`);
          return;
        }
        utterance.voice = match;
      }

      utteranceRef.current = utterance;
      utterance.onstart = () => {
        if (utteranceRef.current !== utterance) return;
        setErrorMessage(null);
        setIsSpeaking(true);
        setVoiceState('speaking');
      };
      utterance.onend = () => {
        if (utteranceRef.current !== utterance) return;
        utteranceRef.current = null;
        setIsSpeaking(false);
        setVoiceState('idle');
      };
      utterance.onerror = (event) => {
        if (utteranceRef.current !== utterance) return;
        utteranceRef.current = null;
        setIsSpeaking(false);
        setVoiceState('error');
        setErrorMessage(`Speech playback failed: ${event.error}.`);
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        utteranceRef.current = null;
        setIsSpeaking(false);
        setVoiceState('error');
        setErrorMessage('Unable to start speech playback in this browser.');
      }
    },
    [availableVoices, isSynthesisSupported, language, speechRate, voiceName, volume]
  );

  return {
    voiceState,
    setVoiceState,
    interimTranscript,
    setInterimTranscript,
    errorMessage,
    setErrorMessage,
    permissionState,
    isRecognitionSupported,
    isSynthesisSupported,
    availableVoices,
    isSpeaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
