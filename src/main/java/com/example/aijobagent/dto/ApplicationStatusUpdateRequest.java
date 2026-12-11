package com.example.aijobagent.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ApplicationStatusUpdateRequest(
        @NotBlank(message = "Status is required")
        @Pattern(regexp = "(?i)APPLIED|INTERVIEW|OFFER|REJECTED|WITHDRAWN",
                message = "Status must be APPLIED, INTERVIEW, OFFER, REJECTED, or WITHDRAWN")
        String status,
        @Size(max = 2000, message = "Notes must be 2000 characters or fewer")
        String notes,
        LocalDate followUpDate
) {
}
