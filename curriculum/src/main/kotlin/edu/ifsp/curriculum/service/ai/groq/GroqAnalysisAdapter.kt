package edu.ifsp.curriculum.service.ai.groq

import edu.ifsp.curriculum.config.GroqProps
import edu.ifsp.curriculum.service.ai.AnalysisPrompt
import edu.ifsp.curriculum.service.ai.AnalysisProvider
import edu.ifsp.curriculum.service.ai.AnalysisResult
import org.springframework.core.io.ClassPathResource
import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient
import tools.jackson.databind.JsonNode
import tools.jackson.databind.ObjectMapper
import java.nio.charset.StandardCharsets

@Component
class GroqAnalysisAdapter(
    private val groqRestClient: RestClient,
    private val props: GroqProps,
    private val objectMapper: ObjectMapper,
) : AnalysisProvider {

    private val resultSchema: JsonNode = loadSchema()

    override fun analyze(prompt: AnalysisPrompt): AnalysisResult {
        require(props.apiKey.isNotBlank()) { "GROQ_API_KEY is not configured" }

        val request = GroqChatRequest(
            model = props.model,
            temperature = 0.0,
            responseFormat = ResponseFormat(
                type = "json_schema",
                jsonSchema = JsonSchemaPayload(
                    name = "analysis-schema",
                    strict = true,
                    schema = resultSchema,
                ),
            ),
            messages = listOf(
                GroqMessage(
                    role = "system",
                    content = prompt.systemInstructions,
                ),
                GroqMessage(
                    role = "user",
                    content = prompt.userMessage,
                ),
            ),
        )

        val response = groqRestClient.post()
            .uri("/chat/completions")
            .body(request)
            .retrieve()
            .body(GroqChatResponse::class.java)
            ?: throw IllegalStateException("[GroqAnalysisAdapter] Empty response from Groq")

        val choice = response.choices.firstOrNull()
            ?: throw IllegalStateException("[GroqAnalysisAdapter] Groq retuned no choices")

        if (!choice.message?.refusal.isNullOrBlank()) {
            throw IllegalStateException("[GroqAnalysisAdapter] Groq refused request: ${choice.message.refusal}")
        }

        val content = choice.message?.content?.takeIf { it.isNotBlank() }
            ?: throw IllegalStateException("[GroqAnalysisAdapter] Groq returned empty content (finishReason=${choice.finishReason})")

        return objectMapper.readValue(content, AnalysisResult::class.java)
    }

    private fun loadSchema(): JsonNode {
        val raw = ClassPathResource(SCHEMA_PATH)
            .getContentAsString(StandardCharsets.UTF_8)

        return objectMapper.readTree(raw)
    }

    private companion object {
        const val SCHEMA_PATH = "ai/schemas/analysis-schema.json"
    }
}
