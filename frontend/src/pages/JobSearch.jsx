import React, { useEffect, useState } from 'react';
import { Bookmark, ExternalLink, Globe, Layers } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import useSavedJobs from '../hooks/useSavedJobs';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import MatchScore from '../components/MatchScore';

const stripHtml = (text) => (text ? text.replace(/<[^>]+>/g, '').trim() : '');

const JobSearch = () => {
  const [searchParams] = useSearchParams();
  const initialTitle = searchParams.get('q') || '';
  const initialLocation = searchParams.get('location') || '';
  const initialSkills = searchParams.get('category') || '';
  const initialSource = searchParams.get('source') === 'live' ? 'live' : 'platform';

  const [source, setSource] = useState(initialSource);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveConfigNotice, setLiveConfigNotice] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [hasMoreLive, setHasMoreLive] = useState(false);
  const [filters, setFilters] = useState({
    title: initialTitle,
    location: initialLocation,
    skills: initialSkills,
  });
  const [activeFilters, setActiveFilters] = useState({
    title: initialTitle,
    location: initialLocation,
    skills: initialSkills,
  });
  const [page, setPage] = useState(0);
  const size = 10;

  const {
    savedByJobId,
    savedByExternalJobId,
    savingJobId,
    savedError,
    toggleSaveJob,
    toggleSaveExternalJob,
  } = useSavedJobs();

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      setError('');
      setLiveConfigNotice('');
      try {
        if (source === 'live') {
          const queryText = [activeFilters.title, activeFilters.skills]
            .filter(Boolean)
            .join(' ')
            .trim();
          const res = await api.get('/jobs/live', {
            params: {
              page,
              size,
              query: queryText || undefined,
              location: activeFilters.location || undefined,
            },
          });
          const items = Array.isArray(res.data) ? res.data : [];
          setJobs(items);
          setHasMoreLive(items.length === size);
        } else {
          const res = await api.get('/jobs', {
            params: { page, size, ...activeFilters },
          });
          setJobs(res.data.content ?? res.data);
          setTotalPages(res.data.totalPages ?? 1);
        }
      } catch (err) {
        const msg = err.response?.data?.message || '';
        if (source === 'live' && (err.response?.status === 503 || msg.includes('ADZUNA_APP_ID'))) {
          setJobs([]);
          setLiveConfigNotice(
            msg || 'Live jobs are not configured yet. Add ADZUNA_APP_ID and ADZUNA_APP_KEY to enable Adzuna listings.'
          );
        } else {
          setError(msg || 'Failed to load jobs.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, [page, activeFilters, source]);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(0);
    setActiveFilters({ ...filters });
  };

  const switchSource = (nextSource) => {
    if (nextSource === source) return;
    setPage(0);
    setJobs([]);
    setSource(nextSource);
  };

  return (
    <div className="animate-page-enter mx-auto max-w-5xl space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Job Search</h1>
          <p className="mt-1 text-sm text-slate-400">
            Search curated platform roles or switch to live external job boards.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900/80 p-1">
          <button
            type="button"
            onClick={() => switchSource('platform')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              source === 'platform'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            Platform Jobs
          </button>
          <button
            type="button"
            onClick={() => switchSource('live')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
              source === 'live'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Globe className="h-4 w-4" />
            Live Jobs (Adzuna)
          </button>
        </div>
      </div>

      <ErrorMessage message={savedError || error} />

      <form
        onSubmit={submitSearch}
        className="glass-panel grid gap-3 rounded-xl p-4 md:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <input
          value={filters.title}
          onChange={(e) => setFilters({ ...filters, title: e.target.value })}
          placeholder="Role or title"
          className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-500"
        />
        <input
          value={filters.location}
          onChange={(e) => setFilters({ ...filters, location: e.target.value })}
          placeholder="Location"
          className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-500"
        />
        <input
          value={filters.skills}
          onChange={(e) => setFilters({ ...filters, skills: e.target.value })}
          placeholder="Technology or skill"
          className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-500"
        />
        <button className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition active:scale-[0.97] hover:bg-emerald-500">
          Search
        </button>
      </form>

      {loading ? (
        <LoadingSpinner text={source === 'live' ? 'Fetching live job listings...' : 'Loading jobs...'} />
      ) : liveConfigNotice ? (
        <div className="glass-panel animate-pop rounded-2xl border border-amber-500/30 p-6 space-y-3">
          <h2 className="text-lg font-semibold text-amber-300">Live job search needs Adzuna API keys</h2>
          <p className="text-sm text-slate-300">{liveConfigNotice}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => switchSource('platform')}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              Browse Platform Jobs
            </button>
            <a
              href="https://developer.adzuna.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-200 hover:border-emerald-400"
            >
              Get Adzuna Keys
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 gap-4">
            {jobs.map((job, index) => {
              const isLive = source === 'live';
              const isSaved = isLive ? !!savedByExternalJobId[job.id] : !!savedByJobId[job.id];
              return (
                <div
                  key={job.id}
                  className="glass-card animate-card-enter flex flex-col justify-between p-4 rounded-xl"
                  style={{ '--stagger-index': index }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-semibold text-slate-100">{job.title}</h2>
                        <p className="text-sm text-slate-400">
                          {job.company} · {job.location}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={savingJobId === job.id}
                        onClick={() => (isLive ? toggleSaveExternalJob(job) : toggleSaveJob(job.id))}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
                          isSaved
                            ? 'animate-pop border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-600 text-slate-300 hover:border-emerald-400 hover:text-emerald-300'
                        }`}
                        aria-label={isSaved ? `Unsave ${job.title}` : `Save ${job.title}`}
                      >
                        <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                        {isSaved ? 'Saved' : 'Save'}
                      </button>
                    </div>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-300">
                      {stripHtml(job.description)}
                    </p>
                    <p className="mt-2 text-sm text-emerald-300">
                      {job.salary || 'Salary not disclosed'} · {job.jobType || 'Job'}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 pt-2 border-t border-slate-700/50">
                    {!isLive ? (
                      <>
                        <MatchScore score={job.matchScore ?? 0} size="sm" />
                        <Link to={`/jobs/${job.id}`} className="text-sm font-medium text-emerald-400 hover:underline">
                          View details →
                        </Link>
                      </>
                    ) : (
                      <>
                        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                          Adzuna Live
                        </span>
                        {job.url && (
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sm font-medium text-emerald-400 hover:underline"
                          >
                            Apply externally
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {jobs.length === 0 && !error && (
            <p className="rounded-xl border border-slate-700 p-6 text-center text-slate-400">
              No jobs match your search.
            </p>
          )}

          <div className="flex justify-between mt-4">
            <button
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              className="rounded bg-slate-700 px-3 py-1.5 text-sm text-white transition hover:bg-slate-600 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={source === 'live' ? !hasMoreLive : page + 1 >= totalPages}
              onClick={() => setPage(page + 1)}
              className="rounded bg-slate-700 px-3 py-1.5 text-sm text-white transition hover:bg-slate-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default JobSearch;
