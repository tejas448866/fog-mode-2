import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AssistantChatMessage } from '@fogmode/shared';
import { Bot, Mic, MicOff, Send, Sparkles, Square, Volume2, VolumeX } from 'lucide-react';
import { api } from '../api/client';
import {
  isSpeechSupported,
  speakRailwayAnnouncement,
  stopRailwaySpeech,
} from '../components/RailwaySignalAlert';
import { useFogMode } from '../context/FogModeContext';

const QUICK_QUESTIONS = [
  'Will I miss my connecting train?',
  'What should I do now?',
  'Find another route to my destination.',
  'How much transfer time do I have?',
  'Is my journey still safe?',
  'What happens if my next train gets delayed?',
];

const ASSISTANT_VOICE_KEY = 'fogmode_assistant_speak_replies';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function AssistantPage() {
  const { selectedSnapshot, journeys, setSelectedJourneyId, isOffline } = useFogMode();
  const [messages, setMessages] = useState<AssistantChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your Fog Mode AI Travel Assistant. Type or tap the microphone to ask about your live multi-train itinerary, connection risk scores, platform transfer times, and recovery routes.',
      timestamp: new Date().toISOString(),
      providerUsed: 'DETERMINISTIC_FALLBACK',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Voice Output (spoken responses)
  const [speakReplies, setSpeakReplies] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(ASSISTANT_VOICE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  // Voice Input (microphone)
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRecSupported = Boolean(getSpeechRecognitionCtor());
  const ttsSupported = isSpeechSupported();

  const toggleSpeakReplies = () => {
    setSpeakReplies((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(ASSISTANT_VOICE_KEY, String(next));
      } catch {
        // ignore
      }
      if (!next) {
        stopRailwaySpeech();
        setSpeakingMsgId(null);
      }
      return next;
    });
  };

  const speakMessage = useCallback(
    (msg: AssistantChatMessage, force = false) => {
      if (!ttsSupported) return;
      if (!speakReplies && !force) return;
      setSpeakingMsgId(msg.id);
      speakRailwayAnnouncement(msg.content);
    },
    [speakReplies, ttsSupported]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;

      const userMsg: AssistantChatMessage = {
        id: `usr_${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setInterimTranscript('');
      setSending(true);

      try {
        if (isOffline) {
          const risk = selectedSnapshot?.riskAssessments[0];
          const offlineReply: AssistantChatMessage = {
            id: `off_${Date.now()}`,
            role: 'assistant',
            content: risk
              ? `[Offline Cached Mode] Based on your cached snapshot (${selectedSnapshot?.syncedAt}), connection ${risk.fromTrainNumber} to ${risk.toTrainNumber} at ${risk.interchangeStationName} is ${risk.riskLevel} with ${risk.remainingBufferMinutes} minutes remaining margin.`
              : '[Offline Cached Mode] Connectivity is unavailable. View cached journeys on the Dashboard.',
            timestamp: new Date().toISOString(),
            providerUsed: 'DETERMINISTIC_FALLBACK',
          };
          setMessages((prev) => [...prev, offlineReply]);
          speakMessage(offlineReply);
          return;
        }

        const res = await api.chatAssistant({
          message: trimmed,
          journeyId: selectedSnapshot?.journey.journeyId,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        });
        setMessages((prev) => [...prev, res.reply]);
        speakMessage(res.reply);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            content: `Unable to reach assistant: ${(err as Error).message}`,
            timestamp: new Date().toISOString(),
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [isOffline, messages, selectedSnapshot, sending, speakMessage]
  );

  // Stop recognition cleanly on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopRailwaySpeech();
    };
  }, []);

  const toggleMic = () => {
    setVoiceError(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Microphone speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    stopRailwaySpeech();
    setSpeakingMsgId(null);

    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;

    let finalText = '';
    rec.onresult = (event) => {
      let interim = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        const phrase = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalText += phrase + ' ';
        } else {
          interim += phrase;
        }
      }
      setInterimTranscript(interim.trim());
      if (finalText.trim()) {
        setInput(finalText.trim());
      }
    };

    rec.onerror = (event) => {
      setVoiceError(
        event.error === 'not-allowed'
          ? 'Microphone permission denied. Allow mic access in browser settings or type below.'
          : `Voice input error: ${event.error ?? 'unknown'}`
      );
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
      setInterimTranscript('');
      const spoken = finalText.trim();
      if (spoken) {
        void sendMessage(spoken);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setVoiceError('Could not start microphone capture. Please try again.');
      setListening(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2E1D13] flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-[#6B8C52]" /> AI Voice Travel Assistant
          </h1>
          <p className="text-sm text-[#5A3E2B] mt-1">
            Speak via microphone or type — powered by Amazon Bedrock with deterministic fallback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ttsSupported && (
            <button
              type="button"
              onClick={toggleSpeakReplies}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                speakReplies
                  ? 'bg-[#EBF2E4] border-[#6B8C52]/45 text-[#465F33]'
                  : 'bg-[#FFFDF9] border-[#CFC3B1] text-[#5A3E2B]'
              }`}
              aria-pressed={speakReplies}
            >
              {speakReplies ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {speakReplies ? 'Speak Replies On' : 'Speak Replies Off'}
            </button>
          )}
          {ttsSupported && speakingMsgId && (
            <button
              type="button"
              onClick={() => {
                stopRailwaySpeech();
                setSpeakingMsgId(null);
              }}
              className="px-3 py-2 rounded-xl bg-[#FBEAEA] border border-[#B83B3B]/40 text-[#8E2626] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Square className="w-3 h-3 fill-current" /> Stop
            </button>
          )}
          {selectedSnapshot && (
            <select
              value={selectedSnapshot.journey.journeyId}
              onChange={(e) => setSelectedJourneyId(e.target.value)}
              className="rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2 text-xs text-[#3B2619]"
            >
              {journeys.map((j) => (
                <option key={j.journey.journeyId} value={j.journey.journeyId}>
                  Context: {j.journey.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => void sendMessage(q)}
            className="px-3 py-1.5 rounded-full bg-[#FFFDF9] border border-[#DDD3C4] text-xs font-medium text-[#462E1F] hover:border-[#D5851F]/60 hover:bg-[#FEF8EC] transition shadow-sm"
          >
            {q}
          </button>
        ))}
      </div>

      {voiceError && (
        <div className="px-4 py-2.5 rounded-xl bg-[#FBF0DD] border border-[#D5851F]/45 text-xs text-[#9B5A0E]">
          {voiceError}
        </div>
      )}

      {/* Chat Transcript */}
      <div className="glass-panel rounded-3xl p-5 flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                  m.role === 'user'
                    ? 'bg-[#462E1F] text-[#FAF7F2] shadow-sm'
                    : 'bg-[#FFFDF9] border border-[#E5DDD0] text-[#3B2619] shadow-sm'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="flex items-center justify-between gap-3">
                    {m.providerUsed && (
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#567540] uppercase font-semibold">
                        <Sparkles className="w-3 h-3 text-[#D5851F]" />
                        {m.providerUsed === 'BEDROCK' ? 'Amazon Bedrock' : 'Deterministic Journey Engine'}
                      </div>
                    )}
                    {ttsSupported && (
                      <button
                        type="button"
                        onClick={() => speakMessage(m, true)}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-[#9B5A0E] hover:underline font-semibold"
                        title="Listen to this response"
                      >
                        <Volume2 className="w-3 h-3" /> Listen
                      </button>
                    )}
                  </div>
                )}
                <p>{m.content}</p>
                {m.suggestedActions && m.suggestedActions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {m.suggestedActions.map((act) => (
                      <Link
                        key={act.route}
                        to={act.route}
                        className="px-2.5 py-1 rounded-lg bg-[#EBF2E4] border border-[#6B8C52]/35 text-[#465F33] text-xs font-semibold hover:bg-[#DFEBD5]"
                      >
                        {act.label} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="text-xs font-mono text-[#567540] animate-pulse">
              Analyzing journey telemetry &amp; connection buffers...
            </div>
          )}
        </div>

        {/* Live Voice Listening Status */}
        {listening && (
          <div className="mt-3 px-4 py-2.5 rounded-xl bg-[#FEF8EC] border border-[#D5851F]/45 flex items-center justify-between gap-3 text-xs text-[#9B5A0E]">
            <span className="inline-flex items-center gap-2 font-semibold">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-mic-ring absolute inline-flex h-full w-full rounded-full bg-[#D5851F]" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#B86E14]" />
              </span>
              Listening... {interimTranscript ? `"${interimTranscript}"` : 'Speak your railway question'}
            </span>
            <button
              type="button"
              onClick={toggleMic}
              className="text-[11px] font-semibold underline"
            >
              Stop
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="mt-4 pt-3 border-t border-[#E5DDD0] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleMic}
            disabled={sending}
            aria-label={listening ? 'Stop microphone input' : 'Start microphone voice input'}
            title={
              speechRecSupported
                ? listening
                  ? 'Stop listening'
                  : 'Ask with your voice'
                : 'Microphone speech recognition unavailable in this browser'
            }
            className={`relative p-2.5 rounded-xl border transition shrink-0 ${
              listening
                ? 'bg-[#D5851F] border-[#B86E14] text-[#FFFDF9] shadow-md'
                : 'bg-[#FFFDF9] border-[#CFC3B1] text-[#462E1F] hover:border-[#D5851F]/60 hover:bg-[#FEF8EC]'
            }`}
          >
            {listening && (
              <span
                aria-hidden="true"
                className="animate-mic-ring absolute inset-0 rounded-xl border-2 border-[#D5851F] pointer-events-none"
              />
            )}
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or click the mic to ask about connection risk, transfers, or routes..."
            className="flex-1 rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-4 py-2.5 text-sm text-[#3B2619] placeholder:text-[#9A8270] focus:border-[#D5851F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl warm-button-primary font-semibold text-sm flex items-center gap-1.5 disabled:opacity-40"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
