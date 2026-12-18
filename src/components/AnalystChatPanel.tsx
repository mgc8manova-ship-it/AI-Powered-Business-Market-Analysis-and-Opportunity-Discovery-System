import React, { useRef, useState } from 'react';
import { ExternalLink, Globe, Loader2, Send } from 'lucide-react';
import type { ChatMessage, GroundedSource, MarketResearchReport } from '../types/research.ts';

interface AnalystChatPanelProps {
  report: MarketResearchReport;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
}

const SUGGESTED_PROMPTS = [
  'Stress-test our pricing against the top two competitors in this report.',
  'Which customer segment gives the fastest payback on acquisition spend?',
  'What hidden operational or regulatory risks could stall expansion in year one?',
  'Draft a 30-second positioning pitch tailored to the primary buyer pain point.',
];

export function AnalystChatPanel({
  report,
  messages,
  onMessagesChange,
}: AnalystChatPanelProps) {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [useWebGrounding, setUseWebGrounding] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const assistantId = `msg_${Date.now()}_a`;
    const initialAssistant: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      text: '',
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    onMessagesChange([...nextHistory, initialAssistant]);
    setInput('');
    setIsStreaming(true);

    try {
      const response = await fetch('/api/research/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          report,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          question: trimmed,
          useWebGrounding,
        }),
      });

      if (!response.ok || !response.body) {
        const errText = await response.text().catch(() => '');
        let errMessage = `Market analyst request failed (${response.status}).`;
        try {
          const parsed = errText ? (JSON.parse(errText) as { error?: string }) : {};
          if (parsed.error) errMessage = parsed.error;
        } catch {
          if (response.status === 404) {
            errMessage = 'Analyst Q&A endpoint not found (404). Ensure /api routes are deployed.';
          }
        }
        throw new Error(errMessage);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedText = '';
      let collectedSources: GroundedSource[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          const line = evt
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          const payload = JSON.parse(line.slice(6));

          if (payload.type === 'delta' && payload.text) {
            accumulatedText += payload.text;
            onMessagesChange([
              ...nextHistory,
              {
                ...initialAssistant,
                text: accumulatedText,
              },
            ]);
            endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } else if (payload.type === 'done') {
            collectedSources = Array.isArray(payload.sources) ? payload.sources : [];
          } else if (payload.type === 'error') {
            throw new Error(payload.error || 'Analyst stream interrupted.');
          }
        }
      }

      onMessagesChange([
        ...nextHistory,
        {
          ...initialAssistant,
          text: accumulatedText || 'No response generated.',
          sources: collectedSources,
        },
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to receive analyst response.';
      setError(message);
      onMessagesChange(nextHistory);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[540px] max-h-[720px]">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Market Analyst Follow-Up</h3>
          <p className="text-xs text-slate-500">
            Interrogate pricing, competitor weaknesses, channels, or unit economics for this brief.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={useWebGrounding}
            onChange={(e) => setUseWebGrounding(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
          />
          <Globe className="w-3.5 h-3.5 text-slate-500" />
          <span>Live Web Grounding</span>
        </label>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="py-6 space-y-4">
            <p className="text-sm text-slate-600">
              Ask a targeted strategic question about <span className="font-medium text-slate-900">{report.reportTitle}</span>, or start with one of these deep-dive prompts:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendQuestion(prompt)}
                  className="text-left p-3.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-700 text-xs font-medium text-slate-800 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="text-xs text-slate-400 mb-1">
                {msg.role === 'user' ? 'You' : 'Market Analyst'}
              </div>
              <div
                className={`max-w-3xl rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {msg.text || (isStreaming ? 'Analyzing market context...' : '')}
              </div>
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Sources:</span>
                  {msg.sources.slice(0, 5).map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 hover:underline truncate max-w-[220px]"
                    >
                      <span className="truncate">{src.title || src.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="mx-6 mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 flex items-center gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming}
          placeholder="Ask a follow-up question about pricing, competitors, or launch strategy..."
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          {isStreaming ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Thinking</span>
            </>
          ) : (
            <>
              <span>Ask</span>
              <Send className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
