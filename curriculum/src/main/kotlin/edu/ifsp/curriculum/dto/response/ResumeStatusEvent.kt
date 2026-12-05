package edu.ifsp.curriculum.dto.response

import edu.ifsp.curriculum.model.ResumeStatus
import java.time.Instant
import java.util.UUID

data class ResumeStatusEvent(
    val jobId: UUID,
    val resumeId: UUID,
    val status: ResumeStatus,
    val updatedAt: Instant = Instant.now(),
)
