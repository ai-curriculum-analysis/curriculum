package edu.ifsp.curriculum.dto.request

import edu.ifsp.curriculum.validation.NoNullChars
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size


data class RequirementDraft(
    @field:NotBlank(message = "Requirement description is mandatory")
    @field:Size(max = 300, message = "Requirement description must have at most 300 characters")
    @field:NoNullChars(message = "Requirement description contains invalid characters")
    val description: String,
    val mandatory: Boolean = true,
)
