package edu.ifsp.curriculum.dto.response

data class UploadResumeResultResponse(
    val filename: String,
    val resume: ResumeSummaryResponse?,
    val rejectionReason: UploadRejectReason?,
)
