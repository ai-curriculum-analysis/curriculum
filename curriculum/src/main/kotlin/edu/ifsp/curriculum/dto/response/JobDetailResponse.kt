package edu.ifsp.curriculum.dto.response

import java.time.Instant
import java.util.UUID

data class JobDetailResponse(
    val id: UUID,
    val title: String,
    val description: String,
    val requirements: List<RequirementResponse>,
    val createdAt: Instant,
    val updatedAt: Instant,
)
