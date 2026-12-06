package edu.ifsp.curriculum.service.ai.groq

import com.fasterxml.jackson.annotation.JsonProperty
import tools.jackson.databind.JsonNode

data class GroqChatRequest(
    val model: String,
    val temperature: Double,
    @field:JsonProperty("max_completion_tokens")
    val maxCompletionTokens: Int,
    @field:JsonProperty("response_format")
    val responseFormat: ResponseFormat,
    val messages: List<GroqMessage>,
)

data class ResponseFormat(
    val type: String,
    @field:JsonProperty("json_schema")
    val jsonSchema: JsonSchemaPayload
)

data class JsonSchemaPayload(
    val name: String,
    val strict: Boolean,
    val schema: JsonNode,
)

data class GroqMessage(
    val role: String,
    val content: String,
)
