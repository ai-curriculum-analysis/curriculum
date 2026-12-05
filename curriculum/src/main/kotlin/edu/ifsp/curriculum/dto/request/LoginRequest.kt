package edu.ifsp.curriculum.dto.request

import edu.ifsp.curriculum.validation.NoNullChars
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class LoginRequest(
    @field:NotBlank(message = "Email is required")
    @field:Size(max = 254, message = "Email must have at most 254 characters")
    @field:NoNullChars(message = "Email contains invalid characters")
    val email: String,

    @field:NotBlank(message = "Password is required")
    @field:Size(min = 8, max = 32, message = "Password must have between 8 and 32 characters")
    val password: String,
)
