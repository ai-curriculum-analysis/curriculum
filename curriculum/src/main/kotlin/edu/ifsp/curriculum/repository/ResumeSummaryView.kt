package edu.ifsp.curriculum.repository

import edu.ifsp.curriculum.model.ResumeStatus
import java.time.Instant
import java.util.UUID

interface ResumeSummaryView {
    val id: UUID
    val originalFilename: String
    val status: ResumeStatus
    val pageCount: Int
    val createdAt: Instant
}
