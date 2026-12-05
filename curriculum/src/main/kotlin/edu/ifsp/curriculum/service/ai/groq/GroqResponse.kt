package edu.ifsp.curriculum.service.ai.groq

import com.fasterxml.jackson.annotation.JsonProperty

data class GroqChatResponse(
    val choices: List<Choice> = emptyList()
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
