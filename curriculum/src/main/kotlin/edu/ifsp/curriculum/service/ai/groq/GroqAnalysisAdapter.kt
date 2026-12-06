package edu.ifsp.curriculum.service.ai.groq

import edu.ifsp.curriculum.config.GroqProps
import edu.ifsp.curriculum.service.ai.AiRateLimitGate
import edu.ifsp.curriculum.service.ai.AiRateLimitedException
import edu.ifsp.curriculum.service.ai.AnalysisPrompt
import edu.ifsp.curriculum.service.ai.AnalysisProvider
import edu.ifsp.curriculum.service.ai.AnalysisResult
import org.springframework.core.io.ClassPathResource
import org.springframework.http.HttpHeaders
import org.springframework.stereotype.Component
import org.springframework.web.client.HttpClientErrorException
import org.springframework.web.client.RestClient
import tools.jackson.databind.JsonNode
import tools.jackson.databind.ObjectMapper
import java.nio.charset.StandardCharsets
import java.time.Duration
import kotlin.math.ceil

@Component
class GroqAnalysisAdapter(
    private val groqRestClient: RestClient,
    private val props: GroqProps,
    private val objectMapper: ObjectMapper,
    private val rateLimitGate: AiRateLimitGate,
) : AnalysisProvider {

    private val resultSchema: JsonNode = loadSchema()

    override fun analyze(prompt: AnalysisPrompt): AnalysisResult {
        require(props.apiKey.isNotBlank()) { "GROQ_API_KEY is not configured" }

        val request = GroqChatRequest(
            model = props.model,
            temperature = 0.0,
            maxCompletionTokens = props.maxCompletionTokens,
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

        val entity = try {
            groqRestClient.post()
                .uri("/chat/completions")
                .body(request)
                .retrieve()
                .toEntity(GroqChatResponse::class.java)
        } catch (ex: HttpClientErrorException.TooManyRequests) {
            val headers = ex.responseHeaders
            val retryAfter = parseDuration(headers?.getFirst(HttpHeaders.RETRY_AFTER))
                ?: parseDuration(headers?.getFirst(HEADER_RESET_TOKENS))
                ?: DEFAULT_RETRY_AFTER
            rateLimitGate.onRateLimited(retryAfter)
            throw AiRateLimitedException(retryAfter, ex)
        }

        val response = entity.body
            ?: throw IllegalStateException("[GroqAnalysisAdapter] Empty response from Groq")

        rateLimitGate.onResponse(
            remainingTokens = entity.headers.getFirst(HEADER_REMAINING_TOKENS)?.toIntOrNull(),
            resetIn = parseDuration(entity.headers.getFirst(HEADER_RESET_TOKENS)),
            usedTokens = response.usage?.totalTokens,
        )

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

    /** Aceita "27" (segundos, usado no retry-after) ou o formato da Groq: "7.66s", "2m59.56s", "120ms". */
    private fun parseDuration(raw: String?): Duration? {
        val value = raw?.trim()?.takeIf { it.isNotEmpty() } ?: return null

        value.toDoubleOrNull()?.let { seconds ->
            return Duration.ofMillis(ceil(seconds * 1000).toLong())
        }

        val parts = DURATION_PART.findAll(value).toList()
        if (parts.isEmpty()) return null

        val millis = parts.sumOf { part ->
            val amount = part.groupValues[1].toDouble()
            when (part.groupValues[2]) {
                "h" -> amount * 3_600_000
                "m" -> amount * 60_000
                "s" -> amount * 1_000
                else -> amount // ms
            }
        }
        return Duration.ofMillis(ceil(millis).toLong())
    }

    private companion object {
        const val SCHEMA_PATH = "ai/schemas/analysis-schema.json"
        const val HEADER_REMAINING_TOKENS = "x-ratelimit-remaining-tokens"
        const val HEADER_RESET_TOKENS = "x-ratelimit-reset-tokens"
        val DEFAULT_RETRY_AFTER: Duration = Duration.ofSeconds(60)
        val DURATION_PART = Regex("""(\d+(?:\.\d+)?)(ms|h|m|s)""")
    }
}
