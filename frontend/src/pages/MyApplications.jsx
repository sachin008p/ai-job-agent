import React, { useEffect, useState } from 'react';
import api from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function MyApplications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/applications/my')
      .then((r) => setApps(r.data))
      .catch(() => setError('Could not load your applications.'))
      .finally(() => setLoading(false));
  }, []);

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
            className="glass-card animate-card-enter flex flex-wrap items-center justify-between gap-4 rounded-xl p-4"
            style={{ '--stagger-index': index }}
          >
            <div>
              <h2 className="font-semibold">{app.jobTitle}</h2>
              <p className="text-sm text-slate-400">
                {app.company} · {app.location}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Applied {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : ''}
              </p>
            </div>
            <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-sm text-cyan-300">
              {app.status}
            </span>
          </article>
        ))}
      </div>
    </div>
  );
}
