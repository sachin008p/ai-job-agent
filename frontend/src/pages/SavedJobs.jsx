import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Building2, ExternalLink, MapPin, Search, Trash2 } from 'lucide-react';
import api from '../api';
import useSavedJobs from '../hooks/useSavedJobs';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function SavedJobs() {
  const { savedJobs, loadingSaved, savedError, removeSavedJob } = useSavedJobs();
  const [filter, setFilter] = useState('');
  const [applyingId, setApplyingId] = useState(null);
  const [appliedJobIds, setAppliedJobIds] = useState({});
  const [actionError, setActionError] = useState('');

  const filteredJobs = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) return savedJobs;
    return savedJobs.filter((job) =>
      [job.title, job.company, job.location].some((value) =>
        (value || '').toLowerCase().includes(query)
      )
    );
  }, [savedJobs, filter]);

  const handleQuickApply = async (jobId) => {
    if (!jobId || applyingId === jobId) return;
    setApplyingId(jobId);
    setActionError('');
    try {
      await api.post('/applications', { jobId });
      setAppliedJobIds((prev) => ({ ...prev, [jobId]: true }));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not submit application.');
    } finally {
      setApplyingId(null);
    }
  };

  if (loadingSaved) return <LoadingSpinner text="Loading saved jobs..." />;

  return (
    <div className="animate-page-enter mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Saved Jobs</h1>
          <p className="mt-1 text-sm text-slate-400">
            Keep track of roles you want to review or apply to later.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm font-semibold text-emerald-300">
          <Bookmark className="h-4 w-4" />
          <span>{savedJobs.length} saved</span>
        </div>
      </div>

      <ErrorMessage message={savedError || actionError} />

      {savedJobs.length > 0 && (
        <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter saved jobs by title, company, or location..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </div>
      )}

      {savedJobs.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <Bookmark className="mx-auto h-10 w-10 text-emerald-400/80" />
          <h2 className="text-xl font-semibold">No saved jobs yet</h2>
          <p className="text-sm text-slate-400">
            Bookmark jobs while browsing or reviewing recommendations to build your shortlist.
          </p>
          <Link
            to="/jobs"
            className="inline-block rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Browse jobs
          </Link>
        </div>
      ) : filteredJobs.length === 0 ? (
        <p className="rounded-xl border border-slate-700 p-6 text-center text-slate-400">
          No saved jobs match "{filter}".
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredJobs.map((job, index) => {
            const isApplied = !!appliedJobIds[job.jobId];
            return (
              <article
                key={job.id}
                className="glass-card animate-card-enter flex flex-col justify-between gap-4 rounded-2xl p-5"
                style={{ '--stagger-index': index }}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-xl font-semibold text-slate-100">
                      {job.title || 'Untitled role'}
                    </h2>
                    <span className="shrink-0 rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
                      {job.jobId != null ? 'Platform' : 'External'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
                    {job.company && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5" />
                        {job.company}
                      </span>
                    )}
                    {job.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location}
                      </span>
                    )}
                  </div>
                  {job.savedAt && (
                    <p className="text-xs text-slate-500">
                      Saved on {new Date(job.savedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {job.jobId != null ? (
                      <>
                        <Link
                          to={`/jobs/${job.jobId}`}
                          className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm font-medium text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
                        >
                          View details
                        </Link>
                        <button
                          type="button"
                          disabled={isApplied || applyingId === job.jobId}
                          onClick={() => handleQuickApply(job.jobId)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                        >
                          {isApplied
                            ? 'Applied'
                            : applyingId === job.jobId
                            ? 'Applying...'
                            : 'Quick apply'}
                        </button>
                      </>
                    ) : (
                      job.externalUrl && (
                        <a
                          href={job.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500"
                        >
                          Open listing
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeSavedJob(job.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-1.5 text-sm text-red-300 transition hover:bg-red-500/10"
                    aria-label={`Remove ${job.title || 'saved job'}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
