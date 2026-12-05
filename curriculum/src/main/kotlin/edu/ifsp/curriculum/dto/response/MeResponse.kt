package edu.ifsp.curriculum.dto.response

import java.util.UUID

data class MeResponse(
    val id: UUID,
    val name: String,
    val email: String,
)
