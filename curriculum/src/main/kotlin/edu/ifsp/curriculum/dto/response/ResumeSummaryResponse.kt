package edu.ifsp.curriculum.dto.response

import com.sun.org.apache.xpath.internal.functions.FuncCount
import edu.ifsp.curriculum.model.Resume
import edu.ifsp.curriculum.model.ResumeStatus
import java.time.Instant
import java.util.UUID

data class ResumeSummaryResponse(
    val id: UUID,
    val originalFilename: String,
    val status: ResumeStatus,
    val pageCount: Int,
    val createdAt: Instant,
)
