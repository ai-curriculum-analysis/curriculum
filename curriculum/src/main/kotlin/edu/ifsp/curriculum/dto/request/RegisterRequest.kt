package edu.ifsp.curriculum.dto.request

import edu.ifsp.curriculum.validation.NoNullChars
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import tools.jackson.databind.annotation.JsonDeserialize

data class RegisterRequest(
    @field:NotBlank(message = "Email is required")
    @field:Email(message = "Invalid email")
    @field:Size(max = 254, message = "Email must have at most 254 characters")
    @field:NoNullChars(message = "Email contains invalid characters")
    val email: String,

    @field:NotBlank(message = "Name is required")
    @field:Size(min = 3, max = 32, message = "Name must have between 3 and 32 characters")
    @field:NoNullChars(message = "Name contains invalid characters")
    val name: String,

    @field:NotBlank(message = "Password is required")
    @field:Size(min = 8, max = 32, message = "Password must have between 8 to 32 characters")
    @field:Pattern(
        regexp = "(?=.*\\p{Lu})(?=.*\\p{Ll})(?=.*\\d)(?=.*[^\\p{L}\\d\\s]).*",
        message = "Password must contain uppercase, lowercase, numbers and special characters"
    )
    @field:NoNullChars(message = "Password contains invalid characters")
    val password: String,
)
