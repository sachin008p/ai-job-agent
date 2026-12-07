package com.example.aijobagent.service;

import com.example.aijobagent.dto.CareerPrepRequest;
import com.example.aijobagent.dto.CareerPrepResponse;
import com.example.aijobagent.model.Job;
import com.example.aijobagent.model.Resume;
import com.example.aijobagent.model.User;
import com.example.aijobagent.repository.ResumeRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Generates tailored cover letters and role-specific interview preparation
 * guides based on the target job posting and candidate profile/resume.
 */
@Service
public class CareerPrepService {

    private static final Logger log = LoggerFactory.getLogger(CareerPrepService.class);

    private final ChatClient chatClient;
    private final JobService jobService;
    private final ResumeRepository resumeRepository;
    private final ObjectMapper objectMapper;

    public CareerPrepService(ChatClient chatClient,
                             JobService jobService,
                             ResumeRepository resumeRepository,
                             ObjectMapper objectMapper) {
        this.chatClient = chatClient;
        this.jobService = jobService;
        this.resumeRepository = resumeRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public CareerPrepResponse generateCareerPrep(Long jobId, User user, CareerPrepRequest request) {
        if (jobId == null) {
            throw new IllegalArgumentException("Job ID must not be null.");
        }
        Job job = jobService.getJobEntityById(jobId);
        String tone = normalizeTone(request != null ? request.tone() : null);
        String customNotes = request != null && request.customNotes() != null ? request.customNotes().trim() : "";
        String candidateContext = buildCandidateContext(user);

        String prompt = """
                You are an expert career coach and technical recruiter.
                Generate a tailored cover letter and interview preparation kit in JSON ONLY (no markdown, no code blocks):
                {
                  "coverLetter": "Complete, ready-to-send cover letter addressed to the hiring team",
                  "keyTalkingPoints": ["point 1", "point 2", "point 3"],
                  "interviewQuestions": [
                    {
                      "question": "Likely interview question for this role",
                      "focusArea": "Short topic label",
                      "sampleApproach": "Concise STAR/technical strategy to answer"
                    }
                  ]
                }

                Tone: %s
                Target Role: %s at %s (%s)
                Required Skills: %s
                Job Description: %s
                Candidate Profile & Resume: %s
                Additional Candidate Notes: %s
                """.formatted(
                tone,
                safeText(job.getTitle(), "Software Engineer"),
                safeText(job.getCompany(), "the company"),
                safeText(job.getLocation(), "Remote"),
                safeText(job.getRequiredSkills(), safeText(job.getTechnology(), "Software development")),
                safeText(job.getDescription(), "No detailed description provided."),
                candidateContext,
                customNotes.isBlank() ? "None" : customNotes
        );

        if (prompt == null) {
            return buildFallback(job, user, tone, customNotes);
        }

        try {
            String raw = chatClient.prompt()
                    .user(prompt)
                    .call()
                    .content();

            if (raw != null && !raw.isBlank()) {
                AiCareerPrepPayload parsed = objectMapper.readValue(cleanJson(raw), AiCareerPrepPayload.class);
                if (parsed.coverLetter() != null && !parsed.coverLetter().isBlank()) {
                    return new CareerPrepResponse(
                            job.getId(),
                            job.getTitle(),
                            job.getCompany(),
                            parsed.coverLetter().trim(),
                            parsed.keyTalkingPoints() != null ? parsed.keyTalkingPoints() : List.of(),
                            parsed.interviewQuestions() != null ? parsed.interviewQuestions() : List.of(),
                            true
                    );
                }
            }
        } catch (JsonProcessingException e) {
            log.warn("Failed to parse AI career prep JSON, using structured fallback", e);
        } catch (RuntimeException e) {
            log.warn("AI career prep call failed, using structured fallback: {}", e.getMessage());
        }

        return buildFallback(job, user, tone, customNotes);
    }

    private String buildCandidateContext(User user) {
        Optional<Resume> resumeOpt = user.getId() == null ? Optional.empty() : resumeRepository.findByUserId(user.getId());
        StringBuilder sb = new StringBuilder();
        sb.append("Name: ").append(safeText(user.getName(), "Candidate"));
        if (user.getSkills() != null && !user.getSkills().isBlank()) {
            sb.append(" | Profile Skills: ").append(user.getSkills());
        }
        if (resumeOpt.isPresent() && resumeOpt.get().getExtractedText() != null && !resumeOpt.get().getExtractedText().isBlank()) {
            String text = resumeOpt.get().getExtractedText();
            sb.append(" | Resume Extract: ").append(text, 0, Math.min(text.length(), 1500));
        }
        return sb.toString();
    }

    private CareerPrepResponse buildFallback(Job job, User user, String tone, String customNotes) {
        String candidateName = safeText(user.getName(), "Candidate");
        String skills = safeText(user.getSkills(), "Java, Spring Boot, REST APIs, and SQL");
        String requiredSkills = safeText(job.getRequiredSkills(), safeText(job.getTechnology(), "modern software engineering"));
        String role = safeText(job.getTitle(), "this role");
        String company = safeText(job.getCompany(), "your team");

        String opener = switch (tone) {
            case "enthusiastic" -> "I am thrilled to apply for the " + role + " position at " + company + "!";
            case "concise" -> "Please accept my application for the " + role + " opening at " + company + ".";
            default -> "I am writing to express my strong interest in the " + role + " position at " + company + ".";
        };

        String notesParagraph = customNotes.isBlank()
                ? ""
                : "\n\nIn particular, I would like to highlight: " + customNotes + ".";

        String coverLetter = "Dear Hiring Team at " + company + ",\n\n"
                + opener + " With hands-on experience in " + skills
                + ", I am confident in my ability to contribute quickly to your engineering goals and deliver reliable, maintainable software.\n\n"
                + "Your focus on " + requiredSkills + " aligns closely with my technical background and ongoing project work."
                + notesParagraph
                + "\n\nThank you for your time and consideration. I would welcome the opportunity to discuss how I can add value to "
                + company + ".\n\nSincerely,\n" + candidateName;

        List<String> talkingPoints = List.of(
                "Connect your experience with " + skills + " directly to " + company + "'s stack (" + requiredSkills + ").",
                "Prepare one concrete end-to-end project example showing problem solving, API/database design, and measurable results.",
                "Highlight how you collaborate across teams, write testable code, and learn new technologies quickly."
        );

        List<CareerPrepResponse.InterviewQuestion> questions = List.of(
                new CareerPrepResponse.InterviewQuestion(
                        "Walk me through a challenging project where you used " + requiredSkills + ".",
                        "Technical Depth",
                        "Use the STAR format: explain the architecture choices, trade-offs you evaluated, and the final impact."
                ),
                new CareerPrepResponse.InterviewQuestion(
                        "How do you ensure code quality, performance, and reliability in production services?",
                        "Engineering Best Practices",
                        "Discuss unit/integration testing, input validation, error handling, and database query optimization."
                ),
                new CareerPrepResponse.InterviewQuestion(
                        "Why are you interested in joining " + company + " as a " + role + "?",
                        "Role & Company Fit",
                        "Tie the role's technical challenges and product domain directly to your career strengths."
                ),
                new CareerPrepResponse.InterviewQuestion(
                        "Tell me about a time you debugged a tricky issue under tight deadlines.",
                        "Problem Solving",
                        "Describe how you isolated the root cause systematically using logs/reproduction steps and prevented recurrence."
                )
        );

        return new CareerPrepResponse(
                job.getId(),
                job.getTitle(),
                job.getCompany(),
                coverLetter,
                talkingPoints,
                questions,
                false
        );
    }

    private String normalizeTone(String tone) {
        if (tone == null || tone.isBlank()) {
            return "professional";
        }
        return switch (tone.trim().toLowerCase()) {
            case "enthusiastic", "concise" -> tone.trim().toLowerCase();
            default -> "professional";
        };
    }

    private String safeText(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private String cleanJson(String text) {
        String trimmed = text.trim();
        if (trimmed.startsWith("```json")) {
            trimmed = trimmed.substring(7);
        } else if (trimmed.startsWith("```")) {
            trimmed = trimmed.substring(3);
        }
        if (trimmed.endsWith("```")) {
            trimmed = trimmed.substring(0, trimmed.length() - 3);
        }
        return trimmed.trim();
    }

    private record AiCareerPrepPayload(
            String coverLetter,
            List<String> keyTalkingPoints,
            List<CareerPrepResponse.InterviewQuestion> interviewQuestions
    ) {
    }
}
