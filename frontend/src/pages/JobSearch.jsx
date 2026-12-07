import React, { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import api from '../api';
import useSavedJobs from '../hooks/useSavedJobs';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import MatchScore from '../components/MatchScore';
import { Link } from 'react-router-dom';

const JobSearch = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({ title: '', location: '', skills: '' });
  const [activeFilters, setActiveFilters] = useState({ title: '', location: '', skills: '' });
  const [page, setPage] = useState(0);
  const size = 10;
  const { savedByJobId, savingJobId, savedError, toggleSaveJob } = useSavedJobs();

  const fetchJobs = async (pageNum) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/jobs', { params: { page: pageNum, size, ...activeFilters } });
      setJobs(res.data.content ?? res.data);
      setTotalPages(res.data.totalPages ?? 1);
    } catch (err) {
      setError('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs(page);
  }, [page, activeFilters]);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(0);
    setActiveFilters(filters);
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="animate-page-enter space-y-4">
      <h1 className="text-2xl font-bold">Job Search</h1>
      <ErrorMessage message={savedError} />
      <form onSubmit={submitSearch} className="glass-panel grid gap-3 rounded-xl p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
        <input value={filters.title} onChange={(e) => setFilters({ ...filters, title: e.target.value })} placeholder="Role or title" className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2" />
        <input value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} placeholder="Location" className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2" />
        <input value={filters.skills} onChange={(e) => setFilters({ ...filters, skills: e.target.value })} placeholder="Technology or skill" className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2" />
        <button className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition active:scale-[0.97] hover:bg-emerald-500">Search</button>
      </form>
      <div className="grid md:grid-cols-2 gap-4">
        {jobs.map((job, index) => {
          const isSaved = !!savedByJobId[job.id];
          return (
            <div key={job.id} className="glass-card animate-card-enter p-4 rounded-xl" style={{ '--stagger-index': index }}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{job.title}</h2>
                  <p className="text-sm text-gray-400">{job.company} · {job.location}</p>
                </div>
                <button
                  type="button"
                  disabled={savingJobId === job.id}
                  onClick={() => toggleSaveJob(job.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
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
              <p className="mt-2 line-clamp-3">{job.description}</p>
              <p className="mt-2 text-sm text-emerald-300">{job.salary} · {job.jobType}</p>
              <MatchScore score={job.matchScore ?? 0} />
              <Link to={`/jobs/${job.id}`} className="text-emerald-400 hover:underline mt-2 block">
                View details →
              </Link>
            </div>
          );
        })}
      </div>
      {jobs.length === 0 && <p className="rounded-xl border border-slate-700 p-6 text-center text-slate-400">No jobs match your search.</p>}
      <div className="flex justify-between mt-4">
        <button
          disabled={page === 0}
          onClick={() => setPage(page - 1)}
          className="bg-gray-600 hover:bg-gray-700 text-white py-1 px-3 rounded"
        >
          Previous
        </button>
        <button
          disabled={page + 1 >= totalPages}
          onClick={() => setPage(page + 1)}
          className="bg-gray-600 hover:bg-gray-700 text-white py-1 px-3 rounded"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default JobSearch;
