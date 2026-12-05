package edu.ifsp.curriculum.dto.response

import com.fasterxml.jackson.annotation.JsonInclude

@JsonInclude(JsonInclude.Include.NON_EMPTY)
data class ErrorResponse(
    val status: Int,
    val message: String,
    val errors: Map<String, String> = emptyMap(),
)
