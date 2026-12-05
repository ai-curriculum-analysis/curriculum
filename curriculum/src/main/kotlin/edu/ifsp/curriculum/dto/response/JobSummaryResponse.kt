package edu.ifsp.curriculum.dto.response

import java.time.Instant
import java.util.UUID

data class JobSummaryResponse(
    val id: UUID,
    val title: String,
    val createdAt: Instant,
    val updatedAt: Instant,
)
