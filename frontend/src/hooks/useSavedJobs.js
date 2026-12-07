import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api';

export default function useSavedJobs() {
  const [savedJobs, setSavedJobs] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [savingKey, setSavingKey] = useState(null);
  const [savedError, setSavedError] = useState('');

  const refreshSavedJobs = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setSavedJobs([]);
      setLoadingSaved(false);
      return;
    }
    setLoadingSaved(true);
    setSavedError('');
    try {
      const res = await api.get('/saved-jobs');
      setSavedJobs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setSavedError(err.response?.data?.message || 'Could not load saved jobs.');
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    refreshSavedJobs();
  }, [refreshSavedJobs]);

  const savedByJobId = useMemo(
    () =>
      savedJobs.reduce((acc, item) => {
        if (item.jobId != null) {
          acc[item.jobId] = item;
        }
        return acc;
      }, {}),
    [savedJobs]
  );

  const savedByExternalJobId = useMemo(
    () =>
      savedJobs.reduce((acc, item) => {
        if (item.externalJobId) {
          acc[item.externalJobId] = item;
        }
        return acc;
      }, {}),
    [savedJobs]
  );

  const toggleSaveJob = useCallback(
    async (jobId) => {
      if (!localStorage.getItem('token')) {
        setSavedError('Please log in to save jobs to your workspace.');
        return;
      }
      if (!jobId || savingKey === jobId) return;
      setSavingKey(jobId);
      setSavedError('');
      try {
        const existing = savedByJobId[jobId];
        if (existing) {
          await api.delete(`/saved-jobs/${existing.id}`);
          setSavedJobs((prev) => prev.filter((item) => item.id !== existing.id));
        } else {
          const res = await api.post('/saved-jobs', { jobId });
          setSavedJobs((prev) => [res.data, ...prev.filter((item) => item.id !== res.data.id)]);
        }
      } catch (err) {
        setSavedError(err.response?.data?.message || 'Could not update saved job.');
      } finally {
        setSavingKey(null);
      }
    },
    [savedByJobId, savingKey]
  );

  const toggleSaveExternalJob = useCallback(
    async (liveJob) => {
      if (!localStorage.getItem('token')) {
        setSavedError('Please log in to save live jobs to your workspace.');
        return;
      }
      if (!liveJob?.id || savingKey === liveJob.id) return;
      setSavingKey(liveJob.id);
      setSavedError('');
      try {
        const existing = savedByExternalJobId[liveJob.id];
        if (existing) {
          await api.delete(`/saved-jobs/${existing.id}`);
          setSavedJobs((prev) => prev.filter((item) => item.id !== existing.id));
        } else {
          const res = await api.post('/saved-jobs', {
            externalJobId: liveJob.id,
            externalJobTitle: liveJob.title,
            externalCompany: liveJob.company,
            externalLocation: liveJob.location,
            externalUrl: liveJob.url,
          });
          setSavedJobs((prev) => [res.data, ...prev.filter((item) => item.id !== res.data.id)]);
        }
      } catch (err) {
        setSavedError(err.response?.data?.message || 'Could not update saved job.');
      } finally {
        setSavingKey(null);
      }
    },
    [savedByExternalJobId, savingKey]
  );

  const removeSavedJob = useCallback(async (savedId) => {
    if (!savedId) return;
    setSavedError('');
    try {
      await api.delete(`/saved-jobs/${savedId}`);
      setSavedJobs((prev) => prev.filter((item) => item.id !== savedId));
    } catch (err) {
      setSavedError(err.response?.data?.message || 'Could not remove saved job.');
    }
  }, []);

  return {
    savedJobs,
    savedByJobId,
    savedByExternalJobId,
    loadingSaved,
    savingJobId: savingKey,
    savedError,
    refreshSavedJobs,
    toggleSaveJob,
    toggleSaveExternalJob,
    removeSavedJob,
  };
}
