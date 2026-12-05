package edu.ifsp.curriculum.dto.response

data class UploadResumesResponse(
    val results: List<UploadResumeResultResponse>,
) {
    val hasSuccessfulUploads: Boolean
        get() = results.any { it.resume != null }
}
