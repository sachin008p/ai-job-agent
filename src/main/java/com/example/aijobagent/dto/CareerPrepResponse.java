package com.example.aijobagent.dto;

import java.util.List;

public record CareerPrepResponse(
        Long jobId,
        String jobTitle,
        String company,
        String coverLetter,
        List<String> keyTalkingPoints,
        List<InterviewQuestion> interviewQuestions,
        boolean aiGenerated
) {
    public record InterviewQuestion(
            String question,
            String focusArea,
            String sampleApproach
    ) {
    }
}
