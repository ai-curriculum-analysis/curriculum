package edu.ifsp.curriculum.service.ai.groq

import com.fasterxml.jackson.annotation.JsonProperty

data class GroqChatResponse(
    val choices: List<Choice> = emptyList(),
    val usage: GroqUsage? = null,
)

data class Choice(
    val message: GroqResponseMessage? = null,
    @param:JsonProperty("finish_reason")
    val finishReason: String? = null,
)

data class GroqResponseMessage(
    val content: String? = null,
    val refusal: String? = null,
)

data class GroqUsage(
    @param:JsonProperty("total_tokens")
    val totalTokens: Int? = null,
)
