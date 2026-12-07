package com.example.aijobagent.service;

import com.example.aijobagent.dto.SavedJobRequest;
import com.example.aijobagent.dto.SavedJobResponse;
import com.example.aijobagent.model.Job;
import com.example.aijobagent.model.SavedJob;
import com.example.aijobagent.model.User;
import com.example.aijobagent.repository.JobRepository;
import com.example.aijobagent.repository.SavedJobRepository;
import com.example.aijobagent.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SavedJobServiceTest {

    @Mock
    private SavedJobRepository savedJobRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private JobRepository jobRepository;

    @InjectMocks
    private SavedJobService savedJobService;

    private User testUser;
    private Job testJob;

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);
        testUser.setEmail("user@example.com");

        testJob = new Job();
        testJob.setId(10L);
        testJob.setTitle("Java Developer");
        testJob.setCompany("Acme Tech");
        testJob.setLocation("Pune");
    }

    @Test
    @SuppressWarnings("null")
    void testSaveInternalJob_Success() {
        SavedJobRequest request = new SavedJobRequest();
        request.setJobId(10L);

        SavedJob savedJob = new SavedJob();
        savedJob.setId(100L);
        savedJob.setUser(testUser);
        savedJob.setJob(testJob);

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(testUser));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(testJob));
        when(savedJobRepository.findByUserAndJobId(testUser, 10L)).thenReturn(Optional.empty());
        when(savedJobRepository.save(any(SavedJob.class))).thenReturn(savedJob);

        SavedJobResponse response = savedJobService.saveJob("user@example.com", request);

        assertNotNull(response);
        assertEquals(100L, response.getId());
        assertEquals(10L, response.getJobId());
        assertEquals("Java Developer", response.getTitle());
    }

    @Test
    @SuppressWarnings("null")
    void testSaveExternalJob_Success() {
        SavedJobRequest request = new SavedJobRequest();
        request.setExternalJobId("ext-42");
        request.setExternalJobTitle("Backend Engineer");
        request.setExternalCompany("RemoteCo");
        request.setExternalLocation("Remote");
        request.setExternalUrl("https://example.com/jobs/42");

        SavedJob savedJob = new SavedJob();
        savedJob.setId(101L);
        savedJob.setUser(testUser);
        savedJob.setExternalJobId("ext-42");
        savedJob.setExternalJobTitle("Backend Engineer");
        savedJob.setExternalCompany("RemoteCo");
        savedJob.setExternalLocation("Remote");
        savedJob.setExternalUrl("https://example.com/jobs/42");

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(testUser));
        when(savedJobRepository.findByUserAndExternalJobId(testUser, "ext-42")).thenReturn(Optional.empty());
        when(savedJobRepository.save(any(SavedJob.class))).thenReturn(savedJob);

        SavedJobResponse response = savedJobService.saveJob("user@example.com", request);

        assertNotNull(response);
        assertEquals("ext-42", response.getExternalJobId());
        assertEquals("Backend Engineer", response.getTitle());
    }

    @Test
    void testSaveJob_BlankExternalId_ThrowsException() {
        SavedJobRequest request = new SavedJobRequest();
        request.setExternalJobId("   ");

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(testUser));

        assertThrows(IllegalArgumentException.class, () -> savedJobService.saveJob("user@example.com", request));
    }

    @Test
    void testUnsaveJob_UnauthorizedUser_ThrowsAccessDenied() {
        User otherUser = new User();
        otherUser.setId(2L);
        otherUser.setEmail("other@example.com");

        SavedJob savedJob = new SavedJob();
        savedJob.setId(55L);
        savedJob.setUser(otherUser);

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(testUser));
        when(savedJobRepository.findById(55L)).thenReturn(Optional.of(savedJob));

        assertThrows(AccessDeniedException.class, () -> savedJobService.unsaveJob("user@example.com", 55L));
    }

    @Test
    void testUnsaveByJobId_Success() {
        SavedJob savedJob = new SavedJob();
        savedJob.setId(77L);
        savedJob.setUser(testUser);
        savedJob.setJob(testJob);

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(testUser));
        when(savedJobRepository.findByUserAndJobId(testUser, 10L)).thenReturn(Optional.of(savedJob));

        savedJobService.unsaveByJobId("user@example.com", 10L);

        verify(savedJobRepository).delete(savedJob);
    }
}
