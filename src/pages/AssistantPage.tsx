import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, Sparkles } from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import type { ChatMessage } from '../types/fogMode';
import SignalOrb from '../components/react-bits/SignalOrb';

const QUICK_PROMPTS = [
  'Will I miss my connecting train?',
  'What should I do now?',
  'Find another route to my destination.',
  'How much transfer time do I have?',
  'Is my journey still safe?'
];

export function AssistantPage() {
  const { selectedSnapshot, journeys, setSelectedJourneyId, askAssistant } = useFogMode();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your Fog Mode AI Travel Assistant. I read your live multi-train itinerary, connection risk scores, platform transfer times, and recovery routes directly. Ask me anything about your active journey.',
      timestamp: new Date().toISOString(),
      providerUsed: 'DETERMINISTIC_FALLBACK'
    }
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString()
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const reply = await askAssistant(trimmed, selectedSnapshot?.journey.journeyId);
      setMessages((prev) => [...prev, reply]);
    } finally {
      setThinking(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 shrink-0">
            <SignalOrb
              state={thinking ? 'thinking' : 'idle'}
              size={48}
              color="#0E2238"
              highlight="#D97706"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2238] flex items-center gap-2">
              <Bot className="w-6 h-6 text-[#0F766E]" /> AI Travel Assistant
            </h1>
            <p className="text-sm text-[#0E2238]/65 mt-0.5">
              Powered by Amazon Bedrock with automatic deterministic fallback—never fabricates
              train availability.
            </p>
          </div>
        </div>

        {selectedSnapshot && (
          <select
            value={selectedSnapshot.journey.journeyId}
            onChange={(e) => setSelectedJourneyId(e.target.value)}
            className="rounded-xl bg-white border border-[#0E2238]/15 px-3 py-2 text-xs text-[#0E2238]"
          >
            {journeys.map((j) => (
              <option key={j.journey.journeyId} value={j.journey.journeyId}>
                Context: {j.journey.title}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => void sendMessage(q)}
            className="px-3.5 py-1.5 rounded-full bg-white border border-[#0E2238]/15 text-xs font-medium text-[#0E2238] hover:bg-[#0D9488] hover:text-[#F8FAFC] hover:border-[#0F766E] transition shadow-xs"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="glass-panel rounded-3xl p-5 flex flex-col h-[500px]">
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                  m.role === 'user'
                    ? 'bg-[#0E2238] text-[#EEF2F7] font-medium'
                    : 'bg-white border border-[#0E2238]/12 text-[#0E2238] shadow-sm'
                }`}
              >
                {m.role === 'assistant' && m.providerUsed && (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#0F766E] uppercase">
                    <Sparkles className="w-3 h-3" />
                    {m.providerUsed === 'BEDROCK'
                      ? 'Amazon Bedrock'
                      : 'Deterministic Journey Engine'}
                  </div>
                )}
                <p>{m.content}</p>
                {m.suggestedActions && m.suggestedActions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {m.suggestedActions.map((act) => (
                      <Link
                        key={act.route}
                        to={act.route}
                        className="px-2.5 py-1 rounded-lg bg-[#D97706] border border-[#B45309] text-[#F8FAFC] text-xs font-bold hover:bg-[#B45309]"
                      >
                        {act.label} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {thinking && (
            <div className="text-xs font-mono font-semibold text-[#0F766E] animate-pulse">
              Analyzing journey telemetry & connection buffers...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="mt-4 pt-3 border-t border-[#0E2238]/10 flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your connection risk, transfer time, or alternative routes..."
            className="flex-1 rounded-xl bg-white border border-[#0E2238]/15 px-4 py-2.5 text-sm text-[#0E2238] focus:border-[#0E2238] focus:outline-none"
          />
          <button
            type="submit"
            disabled={thinking || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] border border-[#B45309] text-[#F8FAFC] font-bold text-sm flex items-center gap-1.5 disabled:opacity-40"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
