package edu.ifsp.curriculum.dto.response

import edu.ifsp.curriculum.model.ResumeStatus
import edu.ifsp.curriculum.service.ai.AnalysisResult
import java.util.UUID
import java.time.Instant

data class ResumeAnalysisResponse(
    val resumeId: UUID,
    val status: ResumeStatus,
    val modelUsed: String?,
    val analysedAt: Instant?,
    val result: AnalysisResult?,
)
