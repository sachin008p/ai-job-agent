package com.example.aijobagent.service;

import com.example.aijobagent.dto.CareerPrepRequest;
import com.example.aijobagent.dto.CareerPrepResponse;
import com.example.aijobagent.model.Job;
import com.example.aijobagent.model.Resume;
import com.example.aijobagent.model.User;
import com.example.aijobagent.repository.ResumeRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.chat.client.ChatClient;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CareerPrepServiceTest {

    @Mock
    private ChatClient chatClient;

    @Mock
    private ChatClient.ChatClientRequestSpec requestSpec;

    @Mock
    private ChatClient.CallResponseSpec callResponseSpec;

    @Mock
    private JobService jobService;

    @Mock
    private ResumeRepository resumeRepository;

    private CareerPrepService careerPrepService;
    private User testUser;
    private Job testJob;

    @BeforeEach
    void setUp() {
        careerPrepService = new CareerPrepService(chatClient, jobService, resumeRepository, new ObjectMapper());

        testUser = new User();
        testUser.setId(1L);
        testUser.setName("John Doe");
        testUser.setEmail("john@example.com");
        testUser.setSkills("Java, Spring Boot, PostgreSQL");

        testJob = new Job();
        testJob.setId(10L);
        testJob.setTitle("Senior Java Developer");
        testJob.setCompany("Acme Tech");
        testJob.setLocation("Pune");
        testJob.setTechnology("Java, Spring Boot");
        testJob.setRequiredSkills("Java, Spring Boot, Microservices");
        testJob.setDescription("Build scalable backend APIs.");
    }

    @Test
    @SuppressWarnings("null")
    void testGenerateCareerPrep_UsesAiJsonResponse() {
        Resume resume = new Resume();
        resume.setExtractedText("5 years building Java and Spring Boot services.");

        when(jobService.getJobEntityById(10L)).thenReturn(testJob);
        when(resumeRepository.findByUserId(1L)).thenReturn(Optional.of(resume));
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(callResponseSpec);
        when(callResponseSpec.content()).thenReturn("""
                ```json
                {
                  "coverLetter": "Dear Acme Tech team, I am excited to apply.",
                  "keyTalkingPoints": ["5 years Java/Spring Boot", "Microservices design"],
                  "interviewQuestions": [
                    {
                      "question": "How do you design resilient microservices?",
                      "focusArea": "Architecture",
                      "sampleApproach": "Cover circuit breakers, retries, and observability."
                    }
                  ]
                }
                ```
                """);

        CareerPrepResponse response = careerPrepService.generateCareerPrep(
                10L, testUser, new CareerPrepRequest("enthusiastic", "Focus on microservices"));

        assertNotNull(response);
        assertTrue(response.aiGenerated());
        assertEquals("Dear Acme Tech team, I am excited to apply.", response.coverLetter());
        assertEquals(2, response.keyTalkingPoints().size());
        assertEquals(1, response.interviewQuestions().size());
    }

    @Test
    @SuppressWarnings("null")
    void testGenerateCareerPrep_FallsBackWhenAiFails() {
        when(jobService.getJobEntityById(10L)).thenReturn(testJob);
        when(resumeRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenThrow(new RuntimeException("OpenAI unavailable"));

        CareerPrepResponse response = careerPrepService.generateCareerPrep(
                10L, testUser, new CareerPrepRequest("concise", "Built REST APIs"));

        assertNotNull(response);
        assertFalse(response.aiGenerated());
        assertTrue(response.coverLetter().contains("Acme Tech"));
        assertTrue(response.coverLetter().contains("Built REST APIs"));
        assertEquals(3, response.keyTalkingPoints().size());
        assertEquals(4, response.interviewQuestions().size());
    }
}
