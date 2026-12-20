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
  hidden?: boolean;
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
  hidden = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [micLevel, setMicLevel] = useState(0);
  const [speechFeedback, setSpeechFeedback] = useState<string | null>(null);
  const [interimText, setInterimText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_BROADCASTS);
  const [lastMessageTicker, setLastMessageTicker] = useState<ChatMessage | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void; start: () => void } | null>(null);
  const isListeningRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const tickerTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const levelRafRef = useRef<number | null>(null);
  const micSessionRef = useRef(0);
  const lastLevelUpdateRef = useRef(0);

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
      isListeningRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (tickerTimerRef.current) clearTimeout(tickerTimerRef.current);
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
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
    micSessionRef.current += 1;
    isListeningRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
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
    setInterimText('');
    setIsListening(false);
    setSpeechFeedback(null);
  };

  const showTransientError = (msg: string) => {
    setSpeechFeedback(msg);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => {
      if (!isListeningRef.current) setSpeechFeedback(null);
    }, 4000);
  };

  const toggleMicrophone = async () => {
    if (isListeningRef.current || isListening) {
      stopMicrophone();
      soundEngine.playClick();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      showTransientError('Tarayıcı mikrofon erişimini desteklemiyor.');
      return;
    }

    // Claim session synchronously BEFORE any await so rapid double-clicks can never leak dual streams
    const sessionId = ++micSessionRef.current;
    isListeningRef.current = true;
    setIsListening(true);
    setInterimText('');
    setSpeechFeedback('Mikrofon açılıyor...');

    // Create & unlock AudioContext inside click gesture so mobile/iframe never suspends it
    let ctx: AudioContext | null = null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
      }
    } catch {
      ctx = null;
    }

    if (!isListeningRef.current || micSessionRef.current !== sessionId) {
      ctx?.close().catch(() => {});
      return;
    }

    // 1. Real microphone stream + live level meter + proximity gain attenuation node
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Guard against user toggling OFF or starting a new session while permission prompt was open
      if (!isListeningRef.current || micSessionRef.current !== sessionId) {
        stream.getTracks().forEach((t) => t.stop());
        ctx?.close().catch(() => {});
        return;
      }

      // Auto-flip toggle OFF if the microphone is unplugged or revoked externally
      stream.getAudioTracks().forEach((track) => {
        track.addEventListener('ended', () => {
          if (micSessionRef.current === sessionId && isListeningRef.current) {
            stopMicrophone();
            showTransientError('Mikrofon bağlantısı kesildi.');
          }
        });
      });

      mediaStreamRef.current = stream;
      soundEngine.playClick();
      setSpeechFeedback('Mikrofon AÇIK — konuşabilirsiniz (kapatmak için anahtara basın)');

      if (ctx) {
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        if (!isListeningRef.current || micSessionRef.current !== sessionId) {
          stream.getTracks().forEach((t) => t.stop());
          ctx.close().catch(() => {});
          return;
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        // Connect source DIRECTLY to analyser so own mic bar stays active even when far from players
        source.connect(analyser);

        const gainNode = ctx.createGain();
        gainNode.gain.value = nearestGain;
        source.connect(gainNode);

        audioCtxRef.current = ctx;
        gainNodeRef.current = gainNode;

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tickLevel = (now: number) => {
          if (!isListeningRef.current || micSessionRef.current !== sessionId || !mediaStreamRef.current) return;
          if (now - lastLevelUpdateRef.current >= 65) {
            lastLevelUpdateRef.current = now;
            analyser.getByteTimeDomainData(data);
            let sumSq = 0;
            for (let i = 0; i < data.length; i++) {
              const v = (data[i] - 128) / 128;
              sumSq += v * v;
            }
            const rms = Math.sqrt(sumSq / data.length);
            setMicLevel(Math.min(100, Math.round(rms * 320)));
          }
          levelRafRef.current = requestAnimationFrame(tickLevel);
        };
        levelRafRef.current = requestAnimationFrame(tickLevel);
      }
    } catch (err) {
      ctx?.close().catch(() => {});
      if (micSessionRef.current !== sessionId) return;
      isListeningRef.current = false;
      setIsListening(false);
      const errName = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        showTransientError('Mikrofon izni reddedildi — tarayıcı ayarlarından izin verin.');
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        showTransientError('Bağlı mikrofon bulunamadı.');
      } else if (errName === 'NotReadableError') {
        showTransientError('Mikrofon başka bir uygulama tarafından kullanılıyor.');
      } else {
        showTransientError('Mikrofon açılamadı, izinleri kontrol edin.');
      }
      return;
    }

    // 2. Continuous Turkish Speech-to-Text while toggle switch remains ON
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
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let fatalErr = false;

      recognition.onresult = (event) => {
        let finalText = '';
        let liveInterim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const res = event.results[i];
          const txt = (res[0]?.transcript ?? '').trim();
          if (!txt) continue;
          if (res.isFinal) {
            finalText = finalText ? `${finalText} ${txt}` : txt;
          } else {
            liveInterim = liveInterim ? `${liveInterim} ${txt}` : txt;
          }
        }
        setInterimText(liveInterim);
        if (finalText) {
          setInputText((prev) => (prev ? `${prev} ${finalText}` : finalText).slice(0, 120));
          setInterimText('');
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          fatalErr = true;
          stopMicrophone();
          showTransientError('Mikrofon konuşma tanıma izni verilmedi.');
        } else if (event.error === 'audio-capture') {
          fatalErr = true;
          stopMicrophone();
          showTransientError('Mikrofon sesi alınamadı.');
        }
      };

      recognition.onend = () => {
        // Auto-restart recognition cleanly while toggle switch stays ON
        if (isListeningRef.current && !fatalErr && recognitionRef.current === recognition) {
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = window.setTimeout(() => {
            if (!isListeningRef.current || recognitionRef.current !== recognition) return;
            try {
              recognition.start();
            } catch {
              // ignore if already started
            }
          }, 220);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      // Live mic audio stream + meter stay active even if SpeechRecognition isn't available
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

  if (hidden) return null;

  return (
    <>
      {/* Minimized Chat Pill & Persistent Mic ON/OFF Toggle Switch (no blur to avoid WebGL flicker) */}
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

          {speechFeedback && !isListening && (
            <div className="max-w-[220px] rounded-lg border border-rose-500/40 bg-rose-950/85 px-2 py-1 text-[9px] text-rose-200">
              {speechFeedback}
            </div>
          )}

          <div className="flex items-center gap-1.5">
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
              role="switch"
              aria-checked={isListening}
              aria-label={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç'}
              onClick={() => void toggleMicrophone()}
              className={`h-7 px-2 rounded-lg border flex items-center gap-1.5 shadow-sm active:scale-95 transition-colors ${
                isListening
                  ? 'border-emerald-400/70 bg-emerald-600/80 text-white'
                  : 'border-white/15 bg-black/30 hover:bg-black/45 text-slate-200'
              }`}
            >
              {isListening ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3 text-slate-400" />}
              <span
                className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors ${
                  isListening ? 'bg-emerald-300/90' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-2.5 w-2.5 transform rounded-full bg-slate-950 transition-transform ${
                    isListening ? 'translate-x-3' : 'translate-x-0.5'
                  }`}
                />
              </span>
              {isListening && (
                <div className="w-8 h-1.5 rounded-full bg-black/40 overflow-hidden">
                  <div
                    className="h-full bg-white transition-all duration-75"
                    style={{ width: `${Math.max(10, micLevel)}%` }}
                  />
                </div>
              )}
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

          {/* Mic Toggle Switch & Live Speech Feedback Bar */}
          <div
            className={`px-2.5 py-1.5 border-b text-[9px] font-semibold flex items-center justify-between gap-2 ${
              isListening
                ? 'bg-emerald-950/60 border-emerald-500/35 text-emerald-200'
                : speechFeedback
                  ? 'bg-rose-950/60 border-rose-500/35 text-rose-200'
                  : 'bg-black/25 border-white/5 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {isListening ? (
                <Mic className="w-3 h-3 text-emerald-400 shrink-0" />
              ) : (
                <MicOff className="w-3 h-3 text-slate-400 shrink-0" />
              )}
              <span className="truncate">
                {interimText
                  ? `"${interimText}"`
                  : speechFeedback || (isListening ? 'Mikrofon AÇIK' : 'Mikrofon KAPALI')}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isListening && (
                <div className="w-10 h-1.5 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-75"
                    style={{ width: `${Math.max(8, micLevel)}%` }}
                  />
                </div>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={isListening}
                aria-label={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç'}
                onClick={() => void toggleMicrophone()}
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  isListening ? 'bg-emerald-500' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    isListening ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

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
              role="switch"
              aria-checked={isListening}
              onClick={() => void toggleMicrophone()}
              title={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç'}
              aria-label={isListening ? 'Mikrofonu Kapat' : 'Mikrofonu Aç'}
              className={`h-7 px-2 rounded-lg flex items-center gap-1 transition-colors shrink-0 text-[9px] font-bold ${
                isListening
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200'
              }`}
            >
              {isListening ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
              <span>{isListening ? 'AÇIK' : 'KAPALI'}</span>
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
