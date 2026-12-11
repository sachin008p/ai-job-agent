import React, { useEffect, useState } from 'react';
import api from '../api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { Link } from 'react-router-dom';

const formatDate = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Simple endpoint could be /api/jobs/count etc.; using placeholder data for now
    const fetchStats = async () => {
      try {
        const [jobsRes, appsRes, savedRes] = await Promise.all([
          api.get('/jobs'),
          api.get('/applications/my'),
          api.get('/saved-jobs'),
        ]);
        const today = new Date();
        const todayString = formatDate(today);
        const followUpCutoff = new Date(today);
        followUpCutoff.setDate(followUpCutoff.getDate() + 7);
        const cutoffString = formatDate(followUpCutoff);
        const followUps = appsRes.data
          .filter((app) => (
            app.followUpDate
            && app.followUpDate <= cutoffString
            && !['OFFER', 'REJECTED', 'WITHDRAWN'].includes(app.status)
          ))
          .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));

        setStats({
          totalJobs: jobsRes.data.totalElements ?? jobsRes.data.content?.length ?? jobsRes.data.length ?? 0,
          myApplications: appsRes.data.length,
          savedJobs: Array.isArray(savedRes.data) ? savedRes.data.length : 0,
          followUps,
          todayString,
        });
      } catch (err) {
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="animate-page-enter space-y-6">
      <section className="mb-8 grid items-center gap-8 rounded-2xl border border-slate-700 bg-[#111a2b] p-6 md:grid-cols-[1fr_280px] md:p-8">
        <div><p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-400">Career workspace</p><h1 className="text-3xl font-bold">Build your next opportunity</h1><p className="mt-3 max-w-xl text-slate-400">Search relevant roles, understand your skill fit and keep every application organised in one place.</p><Link to="/jobs" className="mt-5 inline-block rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition active:scale-[0.97] hover:bg-emerald-500">Explore jobs</Link></div>
        <img src="/career-hero.svg" alt="Career dashboard overview" className="hidden w-full md:block" />
      </section>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card animate-card-enter p-5 rounded-xl" style={{ '--stagger-index': 0 }}>
          <h2 className="text-xl font-semibold mb-2">Total Jobs</h2>
          <p className="text-2xl">{stats.totalJobs}</p>
          <Link to="/jobs" className="text-emerald-400 hover:underline mt-2 block">View Jobs</Link>
        </div>
        <div className="glass-card animate-card-enter p-5 rounded-xl" style={{ '--stagger-index': 1 }}>
          <h2 className="text-xl font-semibold mb-2">Saved Jobs</h2>
          <p className="text-2xl">{stats.savedJobs}</p>
          <Link to="/saved-jobs" className="text-emerald-400 hover:underline mt-2 block">View Saved Jobs</Link>
        </div>
        <div className="glass-card animate-card-enter p-5 rounded-xl" style={{ '--stagger-index': 2 }}>
          <h2 className="text-xl font-semibold mb-2">My Applications</h2>
          <p className="text-2xl">{stats.myApplications}</p>
          <Link to="/applications" className="text-emerald-400 hover:underline mt-2 block">View Applications</Link>
        </div>
        <div className="glass-card animate-card-enter p-5 rounded-xl" style={{ '--stagger-index': 3 }}>
          <h2 className="text-xl font-semibold mb-2">Follow-ups</h2>
          <p className="text-2xl">{stats.followUps.length}</p>
          <p className="mt-2 text-sm text-slate-400">Overdue or due in the next 7 days</p>
        </div>
      </div>
      <section className="glass-panel space-y-3 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Upcoming follow-ups</h2>
          <Link to="/applications" className="text-sm text-emerald-400 hover:underline">Manage applications</Link>
        </div>
        {stats.followUps.length === 0 ? (
          <p className="text-sm text-slate-400">No follow-ups due this week. Add a date to an application to get a reminder here.</p>
        ) : (
          <ul className="divide-y divide-slate-700/70">
            {stats.followUps.slice(0, 5).map((app) => (
              <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">{app.jobTitle}</p>
                  <p className="text-sm text-slate-400">{app.company}</p>
                </div>
                <span className={`text-sm ${app.followUpDate < stats.todayString ? 'text-amber-300' : 'text-slate-300'}`}>
                  {app.followUpDate < stats.todayString ? 'Overdue · ' : ''}
                  {new Date(`${app.followUpDate}T00:00:00`).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
