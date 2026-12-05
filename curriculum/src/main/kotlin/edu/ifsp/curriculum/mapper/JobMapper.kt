package edu.ifsp.curriculum.mapper

import edu.ifsp.curriculum.dto.response.JobDetailResponse
import edu.ifsp.curriculum.dto.response.JobSummaryResponse
import edu.ifsp.curriculum.model.Job

fun Job.toDetail() = JobDetailResponse(
    id = requireNotNull(id),
    title = title,
    description = description,
    createdAt = createdAt,
    updatedAt = updatedAt,
    requirements = requirements.map { it.toResponse() }
)

fun Job.toSummary() = JobSummaryResponse(
    id = requireNotNull(id),
    title = title,
    createdAt = createdAt,
    updatedAt = updatedAt,
)
