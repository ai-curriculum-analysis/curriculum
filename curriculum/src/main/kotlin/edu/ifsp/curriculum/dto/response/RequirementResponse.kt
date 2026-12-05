package edu.ifsp.curriculum.dto.response

import java.util.UUID

data class RequirementResponse(
    val id: UUID,
    val description: String,
    val mandatory: Boolean,
    val position: Int,
)
