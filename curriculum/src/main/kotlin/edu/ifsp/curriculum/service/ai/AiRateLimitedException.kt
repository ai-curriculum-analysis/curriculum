package edu.ifsp.curriculum.service.ai

import java.time.Duration

class AiRateLimitedException(
    val retryAfter: Duration,
    cause: Throwable? = null,
) : RuntimeException("AI provider rate limit reached; retry after $retryAfter", cause)
