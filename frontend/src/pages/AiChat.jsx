import React, { useState } from 'react';
import api from '../api';

export default function AiChat() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const ask = async (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    const q = question.trim();
    setQuestion('');
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const r = await api.post('/agent/ask', { question: q });
      setMessages((m) => [...m, { role: 'assistant', text: r.data.answer }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', text: err.response?.data?.message || 'I could not answer right now.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-page-enter mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">AI career assistant</h1>
      <section className="glass-panel flex min-h-[28rem] flex-col rounded-2xl p-5">
        <div className="flex-1 space-y-4 overflow-y-auto">
          {messages.length === 0 && (
            <p className="text-slate-400">
              Ask about job searches, interview preparation, skills, or your career path.
            </p>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`animate-card-enter max-w-[85%] rounded-xl p-3 ${
                m.role === 'user'
                  ? 'ml-auto bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
            </div>
          ))}
          {loading && (
            <div className="animate-pop inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm text-emerald-300">
              <span>Thinking</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <i className="typing-dot" />
                <i className="typing-dot" />
                <i className="typing-dot" />
              </span>
            </div>
          )}
        </div>
        <form onSubmit={ask} className="mt-5 flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask your career assistant…"
            className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 outline-none transition focus:border-cyan-400"
          />
          <button className="rounded-lg bg-cyan-500 px-4 font-semibold text-slate-950 transition active:scale-[0.97] hover:opacity-90">
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
