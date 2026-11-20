import { SpeechRecognition } from '@capacitor-community/speech-recognition';

const isNative = navigator.userAgent.includes('DarziBook');

const HAS_WEB_SPEECH = typeof window !== 'undefined' &&
  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

export const HAS_SPEECH = isNative || HAS_WEB_SPEECH;

export interface SpeechSession {
  stop(): void;
}

export async function startSpeech(
  lang: string,
  onResult: (text: string) => void,
  onEnd: () => void,
): Promise<SpeechSession | null> {
  if (isNative) {
    return startNativeSpeech(lang, onResult, onEnd);
  }
  if (HAS_WEB_SPEECH) {
    return startWebSpeech(lang, onResult, onEnd);
  }
  return null;
}

async function startNativeSpeech(
  lang: string,
  onResult: (text: string) => void,
  onEnd: () => void,
): Promise<SpeechSession | null> {
  try {
    const { available } = await SpeechRecognition.available();
    if (!available) return null;

    const perm = await SpeechRecognition.checkPermissions();
    if (perm.speechRecognition !== 'granted') {
      const req = await SpeechRecognition.requestPermissions();
      if (req.speechRecognition !== 'granted') return null;
    }

    const result = await SpeechRecognition.start({
      language: lang,
      maxResults: 3,
      popup: false,
      partialResults: false,
    });

    if (result.matches && result.matches.length > 0) {
      onResult(result.matches[0]);
    }
    onEnd();

    return { stop: () => { SpeechRecognition.stop().catch(() => {}); } };
  } catch {
    onEnd();
    return null;
  }
}

function startWebSpeech(
  lang: string,
  onResult: (text: string) => void,
  onEnd: () => void,
): SpeechSession | null {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) return null;

  const recognition = new SR();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = lang;

  recognition.onresult = (event: any) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) {
        onResult(event.results[i][0].transcript);
      }
    }
  };

  recognition.onerror = (e: any) => {
    if (e.error !== 'no-speech') {
      onEnd();
    }
  };

  recognition.onend = () => {
    onEnd();
  };

  try {
    recognition.start();
    return { stop: () => { try { recognition.stop(); } catch {} } };
  } catch {
    onEnd();
    return null;
  }
}
