import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import api from '../api';
import useSavedJobs from '../hooks/useSavedJobs';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import MatchScore from '../components/MatchScore';

export default function JobRecommendations() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { savedByJobId, savingJobId, savedError, toggleSaveJob } = useSavedJobs();

  useEffect(() => {
    api
      .get('/jobs/recommendations')
      .then((r) => setJobs(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Could not load recommendations.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="animate-page-enter space-y-6">
      <h1 className="text-3xl font-bold">Recommended for you</h1>
      <ErrorMessage message={savedError} />
      <div className="grid gap-4 md:grid-cols-2">
        {jobs.map((job, index) => {
          const isSaved = !!savedByJobId[job.jobId];
          return (
            <article key={job.jobId} className="glass-card animate-card-enter rounded-2xl p-5" style={{ '--stagger-index': index }}>
              <div className="flex justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{job.title}</h2>
                  <p className="text-slate-400">
                    {job.company} · {job.location}
                  </p>
                </div>
                <MatchScore score={job.matchPercentage} size="sm" />
              </div>
              <p className="mt-4 text-sm text-slate-300">{job.requiredSkills}</p>
              <p className="mt-2 text-sm text-emerald-300">{job.reason}</p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <Link className="text-emerald-400 hover:underline" to={`/jobs/${job.jobId}`}>
                  View role →
                </Link>
                <button
                  type="button"
                  disabled={savingJobId === job.jobId}
                  onClick={() => toggleSaveJob(job.jobId)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                    isSaved
                      ? 'animate-pop border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-600 text-slate-300 hover:border-emerald-400 hover:text-emerald-300'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
