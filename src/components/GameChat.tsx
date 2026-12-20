import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Mic,
  MicOff,
  Radio,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getRoleById } from '../data/gameCatalog';
import type { PlayerProfile, RoleId, RoomEvent, RoomMember } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

export interface ChatMessage {
  id: string;
  senderName: string;
  senderRole?: RoleId;
  text: string;
  time: string;
  isVoice?: boolean;
  isSelf?: boolean;
}

interface GameChatProps {
  profile: PlayerProfile;
  roomEvents?: RoomEvent[];
  remoteMembers?: RoomMember[];
  playerPos?: { x: number; y: number };
  onSendRoomMessage?: (text: string) => void;
}

const MAX_VOICE_DISTANCE = 480;

function computeProximityVolume(dist: number): number {
  if (dist >= MAX_VOICE_DISTANCE) return 0;
  const linear = Math.max(0, 1 - dist / MAX_VOICE_DISTANCE);
  return Math.pow(linear, 1.6);
}

const INITIAL_BROADCASTS: ChatMessage[] = [
  {
    id: 'msg_init_1',
    senderName: 'Lütfi (İmam)',
    senderRole: 'lutfi',
    text: 'Selamün aleyküm cemaat, Merkez Camii avlusunda öğle ve ikindi vakitlerinde toplanıyoruz.',
    time: '12:00',
  },
  {
    id: 'msg_init_2',
    senderName: 'Mustafa (Santral)',
    senderRole: 'mustafa',
    text: 'Beton Santralinde çimento siloları ve mikserler hazır. Yenişehir apartman temeline döküm var.',
    time: '12:15',
  },
  {
    id: 'msg_init_3',
    senderName: 'Orhan (Kargo)',
    senderRole: 'orhan',
    text: 'Forklift ve kamyonlarla liman kargoları yükleniyor, taşıma görevleri açık.',
    time: '12:20',
  },
];

export const GameChat: React.FC<GameChatProps> = ({
  profile,
  roomEvents = [],
  remoteMembers = [],
  playerPos,
  onSendRoomMessage,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [micLevel, setMicLevel] = useState(0);
  const [speechFeedback, setSpeechFeedback] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_BROADCASTS);
  const [lastMessageTicker, setLastMessageTicker] = useState<ChatMessage | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const tickerTimerRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const levelRafRef = useRef<number | null>(null);

  // Calculate nearby players and proximity-attenuated voice volumes
  const nearbyPlayers = useMemo(() => {
    if (!playerPos || remoteMembers.length === 0) return [];
    return remoteMembers
      .filter((m) => m.uid !== profile.uid)
      .map((m) => {
        const dist = Math.round(Math.hypot(m.x - playerPos.x, m.y - playerPos.y));
        const vol = voiceEnabled ? computeProximityVolume(dist) : 0;
        return {
          uid: m.uid,
          name: m.displayName || 'Oyuncu',
          dist,
          volumePct: Math.round(vol * 100),
          gain: vol,
        };
      })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3);
  }, [playerPos, remoteMembers, profile.uid, voiceEnabled]);

  const nearestGain = nearbyPlayers.length > 0 ? nearbyPlayers[0].gain : voiceEnabled ? 1 : 0;

  // Keep Web Audio proximity gain node updated dynamically as players move closer/farther
  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        nearestGain,
        audioCtxRef.current.currentTime,
        0.08
      );
    }
  }, [nearestGain]);

  // Cleanup audio stream and recognition on unmount
  useEffect(() => {
    return () => {
      if (tickerTimerRef.current) clearTimeout(tickerTimerRef.current);
      if (levelRafRef.current) cancelAnimationFrame(levelRafRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  // Sync incoming Firestore room events into chat log
  useEffect(() => {
    if (roomEvents.length === 0) return;
    const formattedEvents: ChatMessage[] = roomEvents.map((ev) => {
      const rawTs = ev.createdAt as unknown;
      const evDate =
        rawTs && typeof rawTs === 'object' && 'toDate' in rawTs && typeof (rawTs as { toDate: () => Date }).toDate === 'function'
          ? (rawTs as { toDate: () => Date }).toDate()
          : typeof rawTs === 'number' || typeof rawTs === 'string'
            ? new Date(rawTs)
            : new Date();
      const hours = evDate.getHours().toString().padStart(2, '0');
      const mins = evDate.getMinutes().toString().padStart(2, '0');
      return {
        id: ev.eventId,
        senderName: ev.authorName,
        text: ev.message,
        time: `${hours}:${mins}`,
        isSelf: ev.authorUid === profile.uid,
      };
    });

    setMessages((prev) => {
      const existingIds = new Set(prev.map((m) => m.id));
      const newItems = formattedEvents.filter((m) => !existingIds.has(m.id));
      if (newItems.length > 0) {
        const latest = newItems[newItems.length - 1];
        setLastMessageTicker(latest);
        if (tickerTimerRef.current) clearTimeout(tickerTimerRef.current);
        tickerTimerRef.current = window.setTimeout(() => {
          setLastMessageTicker(null);
        }, 5000);
        return [...prev, ...newItems].slice(-60);
      }
      return prev;
    });
  }, [roomEvents, profile.uid]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  const stopMicrophone = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (levelRafRef.current) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      gainNodeRef.current = null;
    }
    setMicLevel(0);
    setIsListening(false);
    setSpeechFeedback(null);
  };

  const toggleMicrophone = async () => {
    if (isListening) {
      stopMicrophone();
      soundEngine.playClick();
      return;
    }

    setIsListening(true);
    setSpeechFeedback('Mikrofon açık — konuşun, bitince kapatın');
    soundEngine.playCashReward();

    // 1. Live microphone audio level meter + proximity gain attenuation pipeline
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          const gainNode = ctx.createGain();
          gainNode.gain.value = nearestGain;
          // Keep monitoring local level silently without feedback echo to speakers
          source.connect(gainNode);
          gainNode.connect(analyser);

          audioCtxRef.current = ctx;
          gainNodeRef.current = gainNode;

          const data = new Uint8Array(analyser.frequencyBinCount);
          const tickLevel = () => {
            if (!mediaStreamRef.current) return;
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) sum += data[i];
            const avg = sum / data.length;
            setMicLevel(Math.min(100, Math.round((avg / 95) * 100)));
            levelRafRef.current = requestAnimationFrame(tickLevel);
          };
          tickLevel();
        }
      }
    } catch {
      setSpeechFeedback('Mikrofon izni verilmedi veya cihaz bulunamadı.');
      setTimeout(() => setSpeechFeedback(null), 3000);
      setIsListening(false);
      return;
    }

    // 2. Turkish Speech-to-Text transcription into chat input
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal?: boolean }> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal?: boolean }> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'tr-TR';
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          finalText += event.results[i][0].transcript;
        }
        const clean = finalText.trim();
        if (clean) {
          setInputText((prev) => (prev ? `${prev} ${clean}` : clean).slice(0, 120));
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          stopMicrophone();
          setSpeechFeedback('Mikrofon izni verilmedi.');
          setTimeout(() => setSpeechFeedback(null), 3000);
        }
      };

      recognition.onend = () => {
        // Keep mic level active if user hasn't manually stopped
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      // Audio level meter continues working even if SpeechRecognition fails
    }
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim().slice(0, 120);
    if (trimmed.length < 2) return;

    soundEngine.playClick();

    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const mins = now.getMinutes().toString().padStart(2, '0');

    const roleDef = getRoleById(profile.selectedRole);
    const newMsg: ChatMessage = {
      id: `chat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      senderName: `${profile.displayName} (${roleDef.characterName})`,
      senderRole: profile.selectedRole,
      text: trimmed,
      time: `${hours}:${mins}`,
      isVoice: isListening,
      isSelf: true,
    };

    setMessages((prev) => [...prev, newMsg].slice(-60));
    setInputText('');

    if (onSendRoomMessage) {
      onSendRoomMessage(trimmed);
    }
  };

  return (
    <>
      {/* Minimized Chat Pill & Mic Quick Toggle (mid-left, no blur to avoid WebGL flicker) */}
      {!isOpen && (
        <div className="fixed bottom-28 sm:bottom-32 left-2 sm:left-3 z-30 pointer-events-auto flex flex-col items-start gap-1">
          {lastMessageTicker && (
            <div
              onClick={() => setIsOpen(true)}
              className="max-w-[200px] sm:max-w-[250px] cursor-pointer rounded-xl border border-white/10 bg-black/30 px-2.5 py-1 shadow-sm text-left"
            >
              <div className="flex items-center gap-1 text-[9px] font-bold text-[#E5A93C] truncate">
                <Volume2 className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{lastMessageTicker.senderName}</span>
                <span className="text-[8px] text-slate-400 font-mono ml-auto">
                  {lastMessageTicker.time}
                </span>
              </div>
              <div className="text-[10px] text-slate-100 truncate mt-0.5">
                {lastMessageTicker.text}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label="Telsiz ve Sohbeti Aç"
              className="h-7 px-2 rounded-lg border border-white/10 bg-black/25 hover:bg-black/40 text-slate-200 flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
            >
              <Radio className="w-3 h-3 text-[#E5A93C]" />
              <span className="text-[10px] font-bold tracking-wide">Sohbet</span>
              <span className="font-mono-num text-[9px] px-1 rounded-full bg-white/10 text-amber-300">
                {messages.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void toggleMicrophone()}
              title={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç'}
              aria-label={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç'}
              className={`h-7 w-7 rounded-lg border flex items-center justify-center shadow-sm active:scale-95 transition-colors ${
                isListening
                  ? 'border-rose-400/60 bg-rose-600/80 text-white'
                  : 'border-white/10 bg-black/25 hover:bg-black/40 text-slate-200'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Expanded Compact Chat Box (low opacity, no backdrop-blur over WebGL) */}
      {isOpen && (
        <div className="fixed bottom-24 sm:bottom-28 left-2 sm:left-3 z-30 pointer-events-auto w-[265px] sm:w-[305px] rounded-2xl border border-white/15 bg-[#0E1116]/75 shadow-2xl overflow-hidden flex flex-col max-h-[245px] sm:max-h-[270px]">
          {/* Header */}
          <div className="px-2.5 py-1.5 border-b border-white/10 flex items-center justify-between bg-black/35">
            <div className="flex items-center gap-1.5 min-w-0">
              <Radio className="w-3 h-3 text-[#E5A93C] shrink-0" />
              <span className="text-[10px] font-bold text-white tracking-wide truncate">
                Sohbet & Yakınlık Ses
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                title={voiceEnabled ? 'Sesli Sohbeti Sustur' : 'Sesli Sohbeti Aç'}
                className={`h-5 px-1.5 rounded text-[9px] font-bold flex items-center gap-0.5 ${
                  voiceEnabled
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'bg-slate-700/60 text-slate-400'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-2.5 h-2.5" /> : <VolumeX className="w-2.5 h-2.5" />}
                <span>{voiceEnabled ? 'Açık' : 'Kapalı'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Sohbeti Küçült"
                className="h-5 w-5 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Proximity Voice Radar Strip */}
          <div className="px-2.5 py-1 border-b border-white/5 bg-black/25 text-[9px] text-slate-300 flex items-center justify-between gap-2">
            {nearbyPlayers.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {nearbyPlayers.map((np) => (
                  <span
                    key={np.uid}
                    className={`whitespace-nowrap px-1.5 py-0.5 rounded font-mono-num ${
                      np.volumePct > 55
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : np.volumePct > 15
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {np.name.slice(0, 8)} {np.dist}m · %{np.volumePct}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-slate-400 truncate">
                Yakında oyuncu yok (mesafe arttıkça ses kısılır)
              </span>
            )}
          </div>

          {/* Mic Active / Speech Feedback Bar */}
          {(isListening || speechFeedback) && (
            <div className="px-2.5 py-1 bg-amber-500/20 border-b border-amber-500/30 text-[9px] font-semibold text-amber-200 flex items-center gap-1.5">
              <Mic className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate flex-1">
                {speechFeedback || 'Mikrofon açık'}
              </span>
              {isListening && (
                <div className="w-12 h-1.5 rounded-full bg-black/50 overflow-hidden shrink-0">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-75"
                    style={{ width: `${Math.max(8, micLevel)}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Messages Feed */}
          <div className="flex-1 p-2 overflow-y-auto space-y-1 text-[10px] text-slate-200">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-lg px-2 py-1 leading-tight ${
                  msg.isSelf
                    ? 'bg-amber-500/20 border border-amber-500/25 ml-4'
                    : 'bg-black/35 border border-white/5 mr-4'
                }`}
              >
                <div className="flex items-center justify-between text-[8px] mb-0.5">
                  <span
                    className={`font-bold ${
                      msg.isSelf ? 'text-amber-300' : 'text-slate-300'
                    }`}
                  >
                    {msg.isVoice ? '🎙 ' : ''}
                    {msg.senderName}
                  </span>
                  <span className="font-mono-num text-slate-400">{msg.time}</span>
                </div>
                <div className="text-slate-100 break-words">{msg.text}</div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Presets */}
          <div className="px-2 py-1 flex items-center gap-1 overflow-x-auto border-t border-white/5 bg-black/20 no-scrollbar">
            {[
              'Selamünaleyküm!',
              'Şantiyeye beton lazım!',
              'Camiye namaza yetiş!',
              'Kargo limana gidiyor.',
            ].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => setInputText(cmd)}
                className="whitespace-nowrap px-1.5 py-0.5 rounded text-[9px] bg-white/5 hover:bg-white/15 text-slate-300 shrink-0"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Input & Microphone Action Bar */}
          <form
            onSubmit={handleSendMessage}
            className="p-1.5 border-t border-white/10 flex items-center gap-1 bg-black/35"
          >
            <input
              type="text"
              value={inputText}
              maxLength={120}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isListening ? 'Konuşun...' : 'Mesaj yaz...'}
              className="flex-1 min-w-0 h-7 rounded-lg bg-black/50 border border-white/10 px-2 text-[10px] text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
            />

            <button
              type="button"
              onClick={() => void toggleMicrophone()}
              title={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç ve Konuş'}
              aria-label={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç'}
              className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                isListening
                  ? 'bg-rose-600 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>

            <button
              type="submit"
              disabled={inputText.trim().length < 2}
              aria-label="Gönder"
              className="h-7 px-2 rounded-lg bg-[#E5A93C] hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold flex items-center justify-center shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
