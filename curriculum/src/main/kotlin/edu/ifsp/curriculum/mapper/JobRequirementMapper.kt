package edu.ifsp.curriculum.mapper

import edu.ifsp.curriculum.dto.response.RequirementResponse
import edu.ifsp.curriculum.model.JobRequirement


fun JobRequirement.toResponse() = RequirementResponse(
    id = requireNotNull(id),
    description = description,
    mandatory = mandatory,
    position = position,
)
