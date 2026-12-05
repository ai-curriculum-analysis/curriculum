package edu.ifsp.curriculum.dto.request

import edu.ifsp.curriculum.validation.NoNullChars
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class RefreshTokenRequest(
    @field:NotBlank(message = "Refresh token is required")
    @field:Size(max = 2048, message = "Refresh token must not exceed 2048 charcters")
    @field:NoNullChars(message = "Refresh token contains invalid characters")
    val refreshToken: String
)
