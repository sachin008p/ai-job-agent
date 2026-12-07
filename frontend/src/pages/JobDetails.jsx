import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import api from '../api';
import useSavedJobs from '../hooks/useSavedJobs';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import MatchScore from '../components/MatchScore';
import CareerPrepPanel from '../components/CareerPrepPanel';

export default function JobDetails() {
  const { id } = useParams();
  const numericId = Number(id);
  const [job, setJob] = useState(null);
  const [match, setMatch] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { savedByJobId, savingJobId, savedError, toggleSaveJob } = useSavedJobs();
  const isSaved = !!savedByJobId[numericId];

  useEffect(() => { api.get(`/jobs/${id}`).then(r => setJob(r.data)).catch(() => setError('Job not found.')); }, [id]);
  const apply = async () => {
    if (!localStorage.getItem('token')) {
      setError('Please log in to apply for this job.');
      return;
    }
    setError('');
    try { await api.post('/applications', { jobId: Number(id) }); setMessage('Application submitted successfully.'); }
    catch (e) { setError(e.response?.data?.message || 'Could not submit application.'); }
  };
  const calculateMatch = async () => {
    if (!localStorage.getItem('token')) {
      setError('Please log in to calculate your skill match.');
      return;
    }
    setError('');
    try { const r = await api.post(`/jobs/${id}/match`); setMatch(r.data); }
    catch (e) { setError(e.response?.data?.message || 'Could not calculate your match.'); }
  };
  if (error && !job) return <ErrorMessage message={error} />;
  if (!job) return <LoadingSpinner />;
  return <div className="animate-page-enter max-w-4xl mx-auto space-y-6">
    <Link to="/jobs" className="text-emerald-400 hover:underline">← Back to jobs</Link>
    <section className="glass-panel rounded-2xl p-6 space-y-4">
      <div><p className="text-emerald-400">{job.company} · {job.location}</p><h1 className="text-3xl font-bold">{job.title}</h1></div>
      <div className="flex flex-wrap gap-2 text-sm"><span className="rounded-full bg-slate-700 px-3 py-1">{job.jobType || 'Full-time'}</span><span className="rounded-full bg-slate-700 px-3 py-1">{job.experience || 'Experience not specified'}</span><span className="rounded-full bg-slate-700 px-3 py-1">{job.salary || 'Salary not disclosed'}</span></div>
      <div><h2 className="text-lg font-semibold">About the role</h2><p className="mt-2 whitespace-pre-wrap text-slate-300">{job.description || 'No description provided.'}</p></div>
      <div><h2 className="text-lg font-semibold">Technology and skills</h2><p className="mt-2 text-slate-300">{job.requiredSkills || job.technology}</p></div>
      <div className="flex flex-wrap gap-3"><button onClick={apply} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition active:scale-[0.97] hover:bg-emerald-500">Apply now</button><button onClick={calculateMatch} className="rounded-lg border border-emerald-400 px-4 py-2 text-emerald-300 transition active:scale-[0.97] hover:bg-emerald-400/10">Calculate my match</button><button type="button" disabled={savingJobId === numericId} onClick={() => toggleSaveJob(numericId)} className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-semibold transition active:scale-[0.97] ${isSaved ? 'animate-pop border-emerald-400/60 bg-emerald-500/15 text-emerald-300' : 'border-slate-600 text-slate-200 hover:border-emerald-400 hover:text-emerald-300'}`}><Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />{isSaved ? 'Saved' : 'Save job'}</button></div>
      {message && <p className="animate-pop text-emerald-400">{message}</p>}{(error || savedError) && <ErrorMessage message={error || savedError} />}
    </section>
    {match && <section className="glass-card animate-pop rounded-2xl p-6 space-y-4"><div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Your match</h2><MatchScore score={match.matchPercentage} size="lg" /></div><p className="text-slate-300">{match.explanation}</p><div className="grid gap-4 md:grid-cols-2"><div><h3 className="font-semibold text-emerald-300">Matched skills</h3><p className="text-slate-300">{match.matchedSkills?.join(', ') || 'None identified'}</p></div><div><h3 className="font-semibold text-amber-300">Skills to develop</h3><p className="text-slate-300">{match.missingSkills?.join(', ') || 'None identified'}</p></div></div></section>}
    <CareerPrepPanel jobId={numericId} jobTitle={job.title} />
  </div>;
}
