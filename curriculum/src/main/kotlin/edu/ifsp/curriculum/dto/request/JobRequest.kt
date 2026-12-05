package edu.ifsp.curriculum.dto.request

import edu.ifsp.curriculum.validation.NoNullChars
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import jakarta.validation.constraints.NotNull

data class JobRequest(
    @field:NotBlank(message = "Title is required")
    @field:Size(max = 300, message = "Title can't have more than 300 characters")
    @field:NoNullChars(message = "Title can't contain invalid characters")
    val title: String,

    @field:NotBlank(message = "Description is required")
    @field:NoNullChars(message = "Description can't contain invalid characters")
    val description: String,

    @field:Valid
    @field:Size(min = 1, max = 15, message = "Requirement size must be between 1 and 15 items")
    val requirements: List<RequirementDraft>
)
