import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api';

export default function useSavedJobs() {
  const [savedJobs, setSavedJobs] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [savingJobId, setSavingJobId] = useState(null);
  const [savedError, setSavedError] = useState('');

  const refreshSavedJobs = useCallback(async () => {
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

  const toggleSaveJob = useCallback(
    async (jobId) => {
      if (!jobId || savingJobId === jobId) return;
      setSavingJobId(jobId);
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
        setSavingJobId(null);
      }
    },
    [savedByJobId, savingJobId]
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
    loadingSaved,
    savingJobId,
    savedError,
    refreshSavedJobs,
    toggleSaveJob,
    removeSavedJob,
  };
}
