package edu.ifsp.curriculum.service.ai

import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component
import java.time.Duration
import java.time.Instant

/**
 * Decide se o worker pode puxar o próximo currículo sem estourar o limite de tokens do provedor.
 *
 * - Após cada resposta, se os tokens restantes na janela forem menores que o custo da última
 *   análise, bloqueia até a janela renovar.
 * - Se mesmo assim o provedor responder 429, bloqueia pelo tempo que ele pedir.
 */
@Component
class AiRateLimitGate {

    private val log = LoggerFactory.getLogger(javaClass)

    @Volatile
    private var blockedUntil: Instant = Instant.EPOCH

    @Volatile
    private var lastRequestTokens: Int = 0

    fun canStart(now: Instant = Instant.now()): Boolean = !now.isBefore(blockedUntil)

    fun onResponse(remainingTokens: Int?, resetIn: Duration?, usedTokens: Int?) {
        usedTokens?.let { lastRequestTokens = it }

        if (remainingTokens != null && resetIn != null && remainingTokens < lastRequestTokens) {
            log.info(
                "AI token budget low (remaining={}, last request={}); pausing worker for {}",
                remainingTokens, lastRequestTokens, resetIn,
            )
            block(resetIn)
        }
    }

    fun onRateLimited(retryAfter: Duration) {
        log.warn("AI provider rate limit hit; pausing worker for {}", retryAfter)
        block(retryAfter)
    }

    private fun block(duration: Duration) {
        val until = Instant.now().plus(duration).plus(SAFETY_MARGIN)
        if (until.isAfter(blockedUntil)) {
            blockedUntil = until
        }
    }

    private companion object {
        val SAFETY_MARGIN: Duration = Duration.ofSeconds(1)
    }
}
