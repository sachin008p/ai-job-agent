package com.example.aijobagent.service;

import com.example.aijobagent.dto.SavedJobRequest;
import com.example.aijobagent.dto.SavedJobResponse;
import com.example.aijobagent.exception.ResourceNotFoundException;
import com.example.aijobagent.model.Job;
import com.example.aijobagent.model.SavedJob;
import com.example.aijobagent.model.User;
import com.example.aijobagent.repository.JobRepository;
import com.example.aijobagent.repository.SavedJobRepository;
import com.example.aijobagent.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Service for managing user-saved job listings, supporting both internal
 * platform jobs and external job board listings.
 */
@Service
public class SavedJobService {

    private final SavedJobRepository savedJobRepository;
    private final UserRepository userRepository;
    private final JobRepository jobRepository;

    public SavedJobService(SavedJobRepository savedJobRepository, UserRepository userRepository, JobRepository jobRepository) {
        this.savedJobRepository = savedJobRepository;
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
    }

    @Transactional
    public SavedJobResponse saveJob(String email, SavedJobRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Saved job request must not be null");
        }
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Long jobId = request.getJobId();
        String externalJobId = request.getExternalJobId();
        if (jobId != null) {
            // Internal job
            Job job = jobRepository.findById(jobId)
                    .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
            
            // Check if already saved
            Optional<SavedJob> existing = savedJobRepository.findByUserAndJobId(user, job.getId());
            if (existing.isPresent()) {
                return mapToResponse(existing.get());
            }

            SavedJob savedJob = new SavedJob();
            savedJob.setUser(user);
            savedJob.setJob(job);
            return mapToResponse(savedJobRepository.save(savedJob));
        } else if (externalJobId != null && !externalJobId.isBlank()) {
            // External job
            String trimmedExternalJobId = externalJobId.trim();
            Optional<SavedJob> existing = savedJobRepository.findByUserAndExternalJobId(user, trimmedExternalJobId);
            if (existing.isPresent()) {
                return mapToResponse(existing.get());
            }

            SavedJob savedJob = new SavedJob();
            savedJob.setUser(user);
            savedJob.setExternalJobId(trimmedExternalJobId);
            savedJob.setExternalJobTitle(request.getExternalJobTitle());
            savedJob.setExternalCompany(request.getExternalCompany());
            savedJob.setExternalLocation(request.getExternalLocation());
            savedJob.setExternalUrl(request.getExternalUrl());
            return mapToResponse(savedJobRepository.save(savedJob));
        } else {
            throw new IllegalArgumentException("Either jobId or externalJobId must be provided");
        }
    }

    @Transactional(readOnly = true)
    public List<SavedJobResponse> getSavedJobs(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return savedJobRepository.findByUserOrderBySavedAtDesc(user).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void unsaveJob(String email, Long savedJobId) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (savedJobId == null) {
            throw new IllegalArgumentException("Saved job ID must not be null");
        }

        SavedJob savedJob = savedJobRepository.findById(savedJobId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved job not found"));

        if (!savedJob.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("Not authorized to remove this saved job");
        }

        savedJobRepository.delete(savedJob);
    }

    /**
     * Removes a saved internal job for the given user by its internal job ID.
     */
    @Transactional
    public void unsaveByJobId(String email, Long jobId) {
        if (jobId == null) {
            throw new IllegalArgumentException("Job ID must not be null");
        }
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        SavedJob savedJob = savedJobRepository.findByUserAndJobId(user, jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved job not found"));

        if (savedJob == null) {
            throw new ResourceNotFoundException("Saved job not found");
        }
        savedJobRepository.delete(savedJob);
    }

    private SavedJobResponse mapToResponse(SavedJob savedJob) {
        SavedJobResponse response = new SavedJobResponse();
        response.setId(savedJob.getId());
        response.setSavedAt(savedJob.getSavedAt());

        if (savedJob.getJob() != null) {
            response.setJobId(savedJob.getJob().getId());
            response.setTitle(savedJob.getJob().getTitle());
            response.setCompany(savedJob.getJob().getCompany());
            response.setLocation(savedJob.getJob().getLocation());
        } else {
            response.setExternalJobId(savedJob.getExternalJobId());
            response.setTitle(savedJob.getExternalJobTitle());
            response.setCompany(savedJob.getExternalCompany());
            response.setLocation(savedJob.getExternalLocation());
            response.setExternalUrl(savedJob.getExternalUrl());
        }

        return response;
    }
}
