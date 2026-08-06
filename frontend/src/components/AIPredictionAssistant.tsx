import React, { useState, useRef, useEffect } from 'react';
import { askAiAssistant } from '../services/productivityApi';
import type { ProductivityRequest } from '../services/productivityApi';

interface AIPredictionAssistantProps {
  currentFormInput: ProductivityRequest;
}

interface Message {
  sender: 'ai' | 'user';
  text: string;
}

export const AIPredictionAssistant: React.FC<AIPredictionAssistantProps> = ({ currentFormInput }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: "Hello Manager! I am your AI ML Assistant. Ask me what-if scenarios based on your current inputs.\n\nE.g.: 'What happens if we reduce overtime?' or 'What if we add 5 workers?'",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [thinkingStep, setThinkingStep] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (text: string) => {
    if (!text.trim() || loading) return;

    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setInput('');
    setLoading(true);

    const steps = [
      'Extracting current line settings...',
      'Injecting counterfactual changes...',
      'Running predictions on XGBoost model...',
      'Formatting comparative impact analysis...',
    ];

    let stepIdx = 0;
    setThinkingStep(steps[0]);
    const stepInterval = setInterval(() => {
      stepIdx++;
      if (stepIdx < steps.length) {
        setThinkingStep(steps[stepIdx]);
      }
    }, 450);

    try {
      const reply = await askAiAssistant(text, currentFormInput);
      clearInterval(stepInterval);
      setMessages((prev) => [...prev, { sender: 'ai', text: reply }]);
    } catch (err) {
      clearInterval(stepInterval);
      setMessages((prev) => [
        ...prev,
        { sender: 'ai', text: '⚠️ Sorry, I could not query the prediction model. Please check backend connection.' },
      ]);
    } finally {
      setLoading(false);
      setThinkingStep('');
    }
  };

  const formatMessageText = (text: string) => {
    return text.split('\n').map((line, i) => {
      if (line.startsWith('### ')) {
        return <h5 key={i} className="text-xs font-bold text-violet-400 mt-3 mb-1.5 uppercase tracking-wider">{line.replace('### ', '')}</h5>;
      }
      if (line.startsWith('- ')) {
        const parts = line.replace('- ', '').split('**');
        return (
          <li key={i} className="ml-4 list-disc text-zinc-300 my-1 font-medium">
            {parts.map((p, idx) => idx % 2 === 1 ? <strong key={idx} className="text-white font-bold">{p}</strong> : p)}
          </li>
        );
      }
      if (line.includes('**')) {
        const parts = line.split('**');
        return (
          <p key={i} className="my-1.5 leading-relaxed font-medium">
            {parts.map((p, idx) => idx % 2 === 1 ? <strong key={idx} className="text-white font-bold">{p}</strong> : p)}
          </p>
        );
      }
      return <p key={i} className="my-1.5 leading-relaxed font-medium">{line}</p>;
    });
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col h-[400px] overflow-hidden shadow-xl">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-800 flex items-center gap-2 bg-zinc-950/20">
        <div className="w-2.5 h-2.5 bg-violet-500 rounded-full animate-pulse"></div>
        <span className="text-xs font-bold text-white uppercase tracking-wider">AI Operations Assistant</span>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 border ${
                m.sender === 'user'
                  ? 'bg-violet-600/10 border-violet-500/20 text-violet-200 rounded-tr-none'
                  : 'bg-zinc-950 border-zinc-850 text-zinc-300 rounded-tl-none'
              }`}
            >
              {formatMessageText(m.text)}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-zinc-950 border border-zinc-850 rounded-2xl rounded-tl-none px-3.5 py-2.5 max-w-[85%] space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></span>
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Thinking...</span>
              </div>
              <p className="text-[10px] text-zinc-400 italic animate-pulse">{thinkingStep}</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Presets */}
      <div className="px-3 py-2 border-t border-zinc-850/50 flex flex-wrap gap-1.5 bg-zinc-950/10">
        <button
          type="button"
          onClick={() => handleSend("What will happen if I reduce overtime?")}
          disabled={loading}
          className="px-2 py-1 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg text-[9px] font-semibold border border-zinc-700/60 cursor-pointer disabled:opacity-50"
        >
          Reduce Overtime
        </button>
        <button
          type="button"
          onClick={() => handleSend("What if I add five workers?")}
          disabled={loading}
          className="px-2 py-1 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg text-[9px] font-semibold border border-zinc-700/60 cursor-pointer disabled:opacity-50"
        >
          Add 5 Workers
        </button>
        <button
          type="button"
          onClick={() => handleSend("Why is this team predicted to perform this way?")}
          disabled={loading}
          className="px-2 py-1 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-lg text-[9px] font-semibold border border-zinc-700/60 cursor-pointer disabled:opacity-50"
        >
          Explain Prediction
        </button>
      </div>

      {/* Input Form */}
      <div className="p-3 border-t border-zinc-800 bg-zinc-950/20">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend(input)}
            placeholder="Ask AI scenario, e.g. What if incentive is 80?"
            className="flex-1 bg-zinc-950 border border-zinc-850 focus:border-violet-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-zinc-200 placeholder-zinc-650 font-medium"
            disabled={loading}
          />
          <button
            type="button"
            onClick={() => handleSend(input)}
            className="px-3.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-[0.96]"
            disabled={loading}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
};
