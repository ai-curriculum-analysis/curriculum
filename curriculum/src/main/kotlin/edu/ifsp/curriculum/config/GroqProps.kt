package edu.ifsp.curriculum.config

import org.springframework.boot.context.properties.ConfigurationProperties
import java.time.Duration

@ConfigurationProperties("spring.groq")
data class GroqProps(
    val baseUrl: String = "https://api.groq.com/openai/v1",
    val apiKey: String = "",
    val model: String = "openai/gpt-oss-120b",
    val timeout: Duration = Duration.ofSeconds(30),
)
