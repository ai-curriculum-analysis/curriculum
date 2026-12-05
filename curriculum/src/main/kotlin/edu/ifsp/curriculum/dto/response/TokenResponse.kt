package edu.ifsp.curriculum.dto.response

import edu.ifsp.curriculum.model.RefreshToken

data class TokenResponse(
    val accessToken: String,
    val refreshToken: String,
    val tokenType: String = "Bearer",
)
