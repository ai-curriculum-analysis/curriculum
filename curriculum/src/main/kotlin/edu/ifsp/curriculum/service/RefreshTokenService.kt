package edu.ifsp.curriculum.service

import edu.ifsp.curriculum.model.RefreshToken
import edu.ifsp.curriculum.repository.RefreshTokenRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Duration
import java.util.Base64
import java.util.UUID
import java.time.Instant
import java.util.HexFormat

@Service
class RefreshTokenService(private val repo: RefreshTokenRepository) {
    private val random = SecureRandom()
    private val ttl = Duration.ofDays(30)

    fun issue(userId: UUID): String {
        val bytes = ByteArray(32).also(random::nextBytes)
        val raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
        repo.save(
            RefreshToken(
                userId = userId,
                tokenHash = hash(raw),
                expiredAt = Instant.now().plus(ttl),
            )
        )
        return raw
    }

    @Transactional(noRollbackFor = [ResponseStatusException::class])
    fun consume(raw: String): UUID {
        val tokenHash = hash(raw)
        val now = Instant.now()
        val token = repo.findByTokenHash(tokenHash) ?: unauthorized()

        if (repo.revokeIfActive(tokenHash, now) == 1) {
            return token.userId
        }

        if (!token.expiredAt.isAfter(now)) {
            unauthorized()
        }

        repo.revokeAllByUserId(token.userId)
        unauthorized()
    }

    private fun hash(raw: String): String =
        HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.toByteArray()))

    private fun unauthorized(): Nothing =
        throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token")
}
