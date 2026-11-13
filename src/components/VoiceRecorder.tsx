import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, Trash2, RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n/context';

function getRecordingMime(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
  if (MediaRecorder.isTypeSupported('audio/aac')) return 'audio/aac';
  return '';
}

function mimeToExt(mime: string): string {
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('aac')) return 'aac';
  if (mime.includes('ogg')) return 'ogg';
  return 'webm';
}

interface Props {
  audio?: Blob;
  audioUrl?: string;
  duration?: number;
  onChange: (audio: Blob | null, duration: number) => void;
}

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function VoiceRecorder({ audio, audioUrl, duration: initDuration, onChange }: Props) {
  const { t } = useI18n();
  const hasExisting = !!(audio || audioUrl);
  const [state, setState] = useState<'idle' | 'recording' | 'recorded'>(hasExisting ? 'recorded' : 'idle');
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [duration, setDuration] = useState(initDuration ?? 0);
  const [currentBlob, setCurrentBlob] = useState<Blob | null>(audio ?? null);
  const [serverUrl, setServerUrl] = useState<string | null>(audioUrl ?? null);

  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
      if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
        mediaRecorder.current.stop();
      }
    };
  }, []);

  async function startRecording() {
    setError('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(t.voice.needsHttps);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = getRecordingMime();
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      mediaRecorder.current = recorder;
      chunks.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        const actualMime = recorder.mimeType || mime || 'audio/webm';
        const blob = new Blob(chunks.current, { type: actualMime });
        setCurrentBlob(blob);
        setDuration(elapsed);
        onChange(blob, elapsed);
        setState('recorded');
      };

      recorder.start();
      setElapsed(0);
      setState('recording');

      const start = Date.now();
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - start) / 1000));
      }, 200);
    } catch {
      setError(t.voice.micDenied);
    }
  }

  function stopRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = undefined;
    }
    if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
      mediaRecorder.current.stop();
    }
  }

  function playAudio() {
    if (!currentBlob && !serverUrl) return;
    if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
    const url = currentBlob ? URL.createObjectURL(currentBlob) : serverUrl!;
    if (currentBlob) blobUrl.current = url;

    const el = new Audio(url);
    audioRef.current = el;

    el.onended = () => {
      setPlaying(false);
      setPlayProgress(0);
    };
    el.ontimeupdate = () => {
      if (el.duration) setPlayProgress(el.currentTime / el.duration);
    };
    el.onerror = () => {
      setPlaying(false);
      setPlayProgress(0);
      setError(t.voice.playbackFailed);
    };

    el.play().catch(() => {
      setPlaying(false);
      setError(t.voice.playbackFailed);
    });
    setPlaying(true);
  }

  function pauseAudio() {
    audioRef.current?.pause();
    setPlaying(false);
  }

  function deleteRecording() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (blobUrl.current) {
      URL.revokeObjectURL(blobUrl.current);
      blobUrl.current = null;
    }
    setCurrentBlob(null);
    setServerUrl(null);
    setDuration(0);
    setPlayProgress(0);
    setPlaying(false);
    onChange(null, 0);
    setState('idle');
  }

  // Idle — big mic button
  if (state === 'idle') {
    return (
      <div>
        <button
          type="button"
          onClick={startRecording}
          className="w-full flex flex-col items-center gap-3 py-6 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 active:bg-slate-100 transition-colors"
        >
          <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center">
            <Mic size={28} className="text-primary-600" />
          </div>
          <span className="text-sm font-semibold text-slate-600">{t.voice.tapToRecord}</span>
        </button>
        {error && (
          <p className="text-xs text-rose-500 text-center mt-2">{error}</p>
        )}
      </div>
    );
  }

  // Recording — pulsing animation + timer + stop
  if (state === 'recording') {
    return (
      <div className="w-full flex flex-col items-center gap-4 py-6 bg-rose-50 rounded-2xl border-2 border-rose-200">
        <div className="relative">
          <div className="absolute inset-0 w-16 h-16 rounded-full bg-rose-300 animate-ping opacity-40" />
          <div className="relative w-16 h-16 rounded-full bg-rose-500 flex items-center justify-center">
            <Mic size={28} className="text-white" />
          </div>
        </div>
        <div className="text-lg font-bold text-rose-600 tabular-nums">{formatTime(elapsed)}</div>
        <span className="text-xs text-rose-500">{t.voice.recording}</span>
        <button
          type="button"
          onClick={stopRecording}
          className="w-14 h-14 rounded-full bg-rose-600 flex items-center justify-center active:bg-rose-700 transition-colors shadow-lg"
          title={t.common.stop}
        >
          <Square size={22} className="text-white" fill="white" />
        </button>
      </div>
    );
  }

  // Recorded — playback + delete + re-record
  return (
    <div className="w-full bg-primary-50 rounded-2xl border border-primary-200 p-4 space-y-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={playing ? pauseAudio : playAudio}
          className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0 active:bg-primary-700 transition-colors"
          title={playing ? t.common.pause : t.common.play}
        >
          {playing ? <Pause size={20} className="text-white" /> : <Play size={20} className="text-white ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="w-full h-2 bg-primary-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-600 rounded-full transition-all duration-200"
              style={{ width: `${playProgress * 100}%` }}
            />
          </div>
          <div className="text-xs text-primary-600 font-medium mt-1">{formatTime(duration)}</div>
        </div>
      </div>

      {error && (
        <p className="text-xs text-rose-500 text-center">{error}</p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={deleteRecording}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-rose-50 text-rose-600 rounded-xl text-sm font-semibold active:bg-rose-100 transition-colors"
        >
          <Trash2 size={14} />
          {t.common.delete}
        </button>
        <button
          type="button"
          onClick={() => {
            deleteRecording();
            setTimeout(startRecording, 100);
          }}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-primary-100 text-primary-700 rounded-xl text-sm font-semibold active:bg-primary-200 transition-colors"
        >
          <RotateCcw size={14} />
          {t.voice.reRecord}
        </button>
      </div>
    </div>
  );
}
