package com.example.aijobagent.service;

import com.example.aijobagent.dto.ApplicationRequest;
import com.example.aijobagent.dto.ApplicationResponse;
import com.example.aijobagent.dto.ApplicationStatusUpdateRequest;
import com.example.aijobagent.model.Application;
import com.example.aijobagent.model.Job;
import com.example.aijobagent.model.User;
import com.example.aijobagent.repository.ApplicationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ApplicationServiceTest {

    @Mock
    private ApplicationRepository applicationRepository;

    @Mock
    private JobService jobService;

    @InjectMocks
    private ApplicationService applicationService;

    private User testUser;
    private Job testJob;

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);
        testUser.setName("John Doe");
        testUser.setEmail("john@example.com");

        testJob = new Job();
        testJob.setId(10L);
        testJob.setTitle("Java Dev");
        testJob.setCompany("Acme");
        testJob.setLocation("Pune");
    }

    @Test
    @SuppressWarnings("null")
    void testApplyForJob_Success() {
        ApplicationRequest request = new ApplicationRequest(10L);

        when(applicationRepository.existsByUserIdAndJobId(1L, 10L)).thenReturn(false);
        when(jobService.getJobEntityById(10L)).thenReturn(testJob);

        Application application = new Application();
        application.setId(100L);
        application.setUser(testUser);
        application.setJob(testJob);
        application.setStatus("APPLIED");

        when(applicationRepository.save(any(Application.class))).thenReturn(application);

        ApplicationResponse response = applicationService.applyForJob(request, testUser);

        assertNotNull(response);
        assertEquals(10L, response.jobId());
        assertEquals("APPLIED", response.status());
    }

    @Test
    void testApplyForJob_Duplicate_ThrowsException() {
        ApplicationRequest request = new ApplicationRequest(10L);

        when(applicationRepository.existsByUserIdAndJobId(1L, 10L)).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> applicationService.applyForJob(request, testUser));
    }

    @Test
    void updateApplicationStatus_SavesStatusNotesAndFollowUpDateForOwner() {
        Application application = new Application();
        application.setId(100L);
        application.setUser(testUser);
        application.setJob(testJob);
        application.setStatus("APPLIED");
        LocalDate followUpDate = LocalDate.of(2026, 12, 15);

        when(applicationRepository.findById(100L)).thenReturn(java.util.Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);

        ApplicationResponse response = applicationService.updateApplicationStatus(
                100L,
                new ApplicationStatusUpdateRequest("interview", "Recruiter call", followUpDate),
                testUser
        );

        assertEquals("INTERVIEW", response.status());
        assertEquals("Recruiter call", response.notes());
        assertEquals(followUpDate, response.followUpDate());
    }

    @Test
    void updateApplicationStatus_RejectsOtherUsersApplication() {
        Application application = new Application();
        application.setId(100L);
        application.setUser(testUser);
        application.setJob(testJob);

        User otherUser = new User();
        otherUser.setId(2L);
        when(applicationRepository.findById(100L)).thenReturn(java.util.Optional.of(application));

        assertThrows(IllegalArgumentException.class, () -> applicationService.updateApplicationStatus(
                100L,
                new ApplicationStatusUpdateRequest("APPLIED", null, null),
                otherUser
        ));
        verify(applicationRepository, never()).save(any(Application.class));
    }
}
