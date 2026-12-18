import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AssistantChatMessage } from '@fogmode/shared';
import { Bot, Send, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useFogMode } from '../context/FogModeContext';

const QUICK_QUESTIONS = [
  'Will I miss my connecting train?',
  'What should I do now?',
  'Find another route to my destination.',
  'How much transfer time do I have?',
  'Is my journey still safe?',
  'What happens if my next train gets delayed?',
];

export function AssistantPage() {
  const { selectedSnapshot, journeys, setSelectedJourneyId, isOffline } = useFogMode();
  const [messages, setMessages] = useState<AssistantChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your Fog Mode AI Travel Assistant. I read your live multi-train itinerary, connection risk scores, platform transfer times, and recovery routes directly. Ask me anything about your active journey.',
      timestamp: new Date().toISOString(),
      providerUsed: 'DETERMINISTIC_FALLBACK',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendMessage = async (text: string) => {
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
    setSending(true);

    try {
      if (isOffline) {
        const risk = selectedSnapshot?.riskAssessments[0];
        setMessages((prev) => [
          ...prev,
          {
            id: `off_${Date.now()}`,
            role: 'assistant',
            content: risk
              ? `[Offline Cached Mode] Based on your cached snapshot (${selectedSnapshot?.syncedAt}), connection ${risk.fromTrainNumber}→${risk.toTrainNumber} at ${risk.interchangeStationName} is ${risk.riskLevel} with ${risk.remainingBufferMinutes}m remaining margin.`
              : '[Offline Cached Mode] Connectivity is unavailable. View cached journeys on the Dashboard.',
            timestamp: new Date().toISOString(),
            providerUsed: 'DETERMINISTIC_FALLBACK',
          },
        ]);
        return;
      }

      const res = await api.chatAssistant({
        message: trimmed,
        journeyId: selectedSnapshot?.journey.journeyId,
        history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [...prev, res.reply]);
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
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-cyan-400" /> AI Travel Assistant
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Powered by Amazon Bedrock with automatic deterministic fallback—never fabricates train availability.
          </p>
        </div>

        {selectedSnapshot && (
          <select
            value={selectedSnapshot.journey.journeyId}
            onChange={(e) => setSelectedJourneyId(e.target.value)}
            className="rounded-xl bg-navy-900 border border-slate-700 px-3 py-2 text-xs text-white"
          >
            {journeys.map((j) => (
              <option key={j.journey.journeyId} value={j.journey.journeyId}>
                Context: {j.journey.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => void sendMessage(q)}
            className="px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700 text-xs text-cyan-200 hover:border-cyan-400/50 transition"
          >
            {q}
          </button>
        ))}
      </div>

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
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                    : 'bg-navy-950/90 border border-slate-800 text-slate-200'
                }`}
              >
                {m.role === 'assistant' && m.providerUsed && (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-cyan-300 uppercase">
                    <Sparkles className="w-3 h-3" />
                    {m.providerUsed === 'BEDROCK' ? 'Amazon Bedrock' : 'Deterministic Journey Engine'}
                  </div>
                )}
                <p>{m.content}</p>
                {m.suggestedActions && m.suggestedActions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {m.suggestedActions.map((act) => (
                      <Link
                        key={act.route}
                        to={act.route}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 text-xs font-medium hover:bg-cyan-500/25"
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
            <div className="text-xs font-mono text-cyan-300 animate-pulse">
              Analyzing journey telemetry &amp; connection buffers...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your connection risk, transfer time, or alternative routes..."
            className="flex-1 rounded-xl bg-navy-950 border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-semibold text-sm flex items-center gap-1.5 disabled:opacity-40"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
