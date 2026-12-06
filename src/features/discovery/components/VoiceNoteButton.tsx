import React, { useEffect, useRef, useState } from 'react';
import { Mic, Play, Pause, Square, Trash2 } from 'lucide-react';
import { VoiceNoteClip } from '../../../shared/types/ecr';

interface VoiceNoteButtonProps {
  clip?: VoiceNoteClip;
  onSaveClip: (clip: VoiceNoteClip) => void;
  onDeleteClip: () => void;
  onTranscript?: (text: string) => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceNoteButton: React.FC<VoiceNoteButtonProps> = ({
  clip,
  onSaveClip,
  onDeleteClip,
  onTranscript,
}) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptRef = useRef('');

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioRef.current?.pause();
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      transcriptRef.current = '';

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(blob);
        onSaveClip({
          audioUrl,
          durationSec: Math.max(1, seconds),
          transcript: transcriptRef.current.trim() || undefined,
        });
        if (transcriptRef.current.trim() && onTranscript) {
          onTranscript(transcriptRef.current.trim());
        }
        stream.getTracks().forEach((t) => t.stop());
      };

      // Optional Speech-to-Text helper
      const SpeechCtor =
        (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
          .webkitSpeechRecognition;

      if (SpeechCtor) {
        try {
          const sr = new SpeechCtor();
          sr.continuous = true;
          sr.interimResults = false;
          sr.lang = 'en-US';
          sr.onresult = (event) => {
            const parts: string[] = [];
            for (let i = 0; i < event.results.length; i++) {
              parts.push(event.results[i][0].transcript);
            }
            transcriptRef.current = parts.join(' ');
          };
          sr.start();
          speechRef.current = sr;
        } catch {
          // Ignore speech recognition errors; audio recording still works
        }
      }

      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setErrorMsg('Mic permission needed for voice notes.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      speechRef.current?.stop();
    } catch {
      // ignore
    }
    recorderRef.current?.stop();
    setRecording(false);
  };

  const togglePlay = () => {
    if (!clip) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(clip.audioUrl);
      audioRef.current.onended = () => setPlaying(false);
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setPlaying(true);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!recording && !clip && (
        <button
          type="button"
          onClick={startRecording}
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/90 px-3.5 py-2 font-game text-xs font-bold text-slate-700 shadow-xs backdrop-blur-md transition hover:border-teal-500 hover:text-teal-700"
        >
          <Mic className="h-3.5 w-3.5 text-rose-500" />
          <span>Voice Note</span>
        </button>
      )}

      {recording && (
        <button
          type="button"
          onClick={stopRecording}
          className="inline-flex items-center gap-2 rounded-full border border-rose-400 bg-rose-500 px-3.5 py-2 font-game text-xs font-bold text-white shadow transition hover:bg-rose-600"
        >
          <Square className="h-3 w-3 fill-white text-white" />
          <span>Stop · {seconds}s</span>
        </button>
      )}

      {clip && !recording && (
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-300 bg-teal-50/95 px-3 py-1.5 text-xs text-teal-900 backdrop-blur-md">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause voice note' : 'Play voice note'}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white transition hover:bg-teal-700"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
          <span className="font-game text-[11px] font-bold">
            Voice Note ({clip.durationSec}s)
          </span>
          <button
            type="button"
            onClick={() => {
              audioRef.current?.pause();
              setPlaying(false);
              onDeleteClip();
            }}
            aria-label="Delete voice note"
            className="rounded-full p-1 text-slate-500 transition hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <span className="text-[11px] text-amber-600">{errorMsg}</span>
      )}
    </div>
  );
};
