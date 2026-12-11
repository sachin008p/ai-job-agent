import React, { useEffect, useState } from 'react';
import api from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const APPLICATION_STATUSES = ['APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'];

export default function MyApplications() {
  const [apps, setApps] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [savedId, setSavedId] = useState(null);

  useEffect(() => {
    api
      .get('/applications/my')
      .then((r) => {
        setApps(r.data);
        setDrafts(Object.fromEntries(r.data.map((app) => [
          app.id,
          {
            status: app.status,
            notes: app.notes || '',
            followUpDate: app.followUpDate || '',
          },
        ])));
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load your applications.'))
      .finally(() => setLoading(false));
  }, []);

  const updateDraft = (id, field, value) => {
    setDrafts((current) => ({
      ...current,
      [id]: { ...current[id], [field]: value },
    }));
    setSavedId(null);
  };

  const saveApplication = async (event, id) => {
    event.preventDefault();
    setSavingId(id);
    setError('');
    setSavedId(null);
    try {
      const response = await api.put(`/applications/${id}/status`, {
        ...drafts[id],
        notes: drafts[id].notes || null,
        followUpDate: drafts[id].followUpDate || null,
      });
      setApps((current) => current.map((app) => app.id === id ? response.data : app));
      setSavedId(id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your application updates.');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-page-enter mx-auto max-w-4xl space-y-6">
      <h1 className="text-3xl font-bold">My applications</h1>
      <ErrorMessage message={error} />
      {!error && apps.length === 0 && (
        <p className="text-slate-400">You have not applied to any jobs yet.</p>
      )}
      <div className="space-y-3">
        {apps.map((app, index) => (
          <article
            key={app.id}
            className="glass-card animate-card-enter rounded-xl p-4"
            style={{ '--stagger-index': index }}
          >
            <form onSubmit={(event) => saveApplication(event, app.id)} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{app.jobTitle}</h2>
                  <p className="text-sm text-slate-400">
                    {app.company} · {app.location}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Applied {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : ''}
                  </p>
                </div>
                <label className="space-y-1 text-sm text-slate-400">
                  <span className="block">Status</span>
                  <select
                    value={drafts[app.id]?.status || app.status}
                    onChange={(event) => updateDraft(app.id, 'status', event.target.value)}
                    className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100"
                  >
                    {APPLICATION_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
                <label className="space-y-1 text-sm text-slate-400">
                  <span className="block">Follow-up date</span>
                  <input
                    type="date"
                    value={drafts[app.id]?.followUpDate || ''}
                    onChange={(event) => updateDraft(app.id, 'followUpDate', event.target.value)}
                    className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100"
                  />
                </label>
                <label className="space-y-1 text-sm text-slate-400">
                  <span className="block">Notes</span>
                  <textarea
                    value={drafts[app.id]?.notes || ''}
                    onChange={(event) => updateDraft(app.id, 'notes', event.target.value)}
                    maxLength={2000}
                    rows={2}
                    placeholder="Add interview details or a reminder..."
                    className="w-full resize-y rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-500"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3">
                {savedId === app.id && <span className="text-sm text-emerald-400">Saved</span>}
                <button
                  type="submit"
                  disabled={savingId === app.id}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingId === app.id ? 'Saving...' : 'Save updates'}
                </button>
              </div>
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
