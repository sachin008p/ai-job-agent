import React, { useState } from 'react';
import { Check, Copy, Download, FileText, MessageSquareQuote, Sparkles } from 'lucide-react';
import api from '../api';
import ErrorMessage from './ErrorMessage';

const TONES = [
  { id: 'professional', label: 'Professional' },
  { id: 'enthusiastic', label: 'Enthusiastic' },
  { id: 'concise', label: 'Concise' },
];

export default function CareerPrepPanel({ jobId, jobTitle }) {
  const [tone, setTone] = useState('professional');
  const [customNotes, setCustomNotes] = useState('');
  const [prep, setPrep] = useState(null);
  const [activeTab, setActiveTab] = useState('cover-letter');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const generate = async (e) => {
    e.preventDefault();
    if (!localStorage.getItem('token')) {
      setError('Please log in to generate a tailored cover letter and interview prep kit.');
      return;
    }
    setLoading(true);
    setError('');
    setCopied(false);
    try {
      const res = await api.post(`/jobs/${jobId}/career-prep`, { tone, customNotes });
      setPrep(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not generate career prep right now.');
    } finally {
      setLoading(false);
    }
  };

  const copyCoverLetter = async () => {
    if (!prep?.coverLetter) return;
    try {
      await navigator.clipboard.writeText(prep.coverLetter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not access clipboard. You can still download or copy manually.');
    }
  };

  const downloadCoverLetter = () => {
    if (!prep?.coverLetter) return;
    const blob = new Blob([prep.coverLetter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (jobTitle || 'cover-letter').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.download = `${safeName}-cover-letter.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="glass-panel rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            AI Career Prep Studio
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-100">
            Cover letter & interview prep
          </h2>
          <p className="text-sm text-slate-400">
            Tailored using your uploaded resume, profile skills, and this role’s requirements.
          </p>
        </div>
        {prep && (
          <span
            className={`animate-pop rounded-full border px-3 py-1 text-xs font-semibold ${
              prep.aiGenerated
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
            }`}
          >
            {prep.aiGenerated ? 'AI Generated' : 'Smart Template'}
          </span>
        )}
      </div>

      <form onSubmit={generate} className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400 mr-1">Tone:</span>
          {TONES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTone(item.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                tone === item.id
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            placeholder="Optional highlight (e.g., Built Spring Boot microservices at scale)"
            className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition active:scale-[0.97] hover:bg-emerald-500 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Generating...' : prep ? 'Regenerate' : 'Generate kit'}
          </button>
        </div>
      </form>

      <ErrorMessage message={error} />

      {prep && (
        <div className="animate-pop space-y-4 border-t border-slate-700/70 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('cover-letter')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === 'cover-letter'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <FileText className="h-4 w-4" />
              Cover Letter
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('talking-points')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === 'talking-points'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              Key Talking Points ({prep.keyTalkingPoints?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('interview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === 'interview'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <MessageSquareQuote className="h-4 w-4" />
              Interview Prep ({prep.interviewQuestions?.length || 0})
            </button>
          </div>

          {activeTab === 'cover-letter' && (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={copyCoverLetter}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={downloadCoverLetter}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .txt
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-700 bg-slate-900/80 p-4 font-sans text-sm leading-relaxed text-slate-200">
                {prep.coverLetter}
              </pre>
            </div>
          )}

          {activeTab === 'talking-points' && (
            <ul className="space-y-2.5">
              {(prep.keyTalkingPoints || []).map((point, index) => (
                <li
                  key={index}
                  className="glass-card animate-card-enter rounded-xl p-3.5 text-sm text-slate-200"
                  style={{ '--stagger-index': index }}
                >
                  {point}
                </li>
              ))}
            </ul>
          )}

          {activeTab === 'interview' && (
            <div className="space-y-3">
              {(prep.interviewQuestions || []).map((item, index) => (
                <article
                  key={index}
                  className="glass-card animate-card-enter rounded-xl p-4 space-y-2"
                  style={{ '--stagger-index': index }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-100">{item.question}</h3>
                    {item.focusArea && (
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                        {item.focusArea}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300">{item.sampleApproach}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
