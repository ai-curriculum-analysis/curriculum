package edu.ifsp.curriculum.repository

import edu.ifsp.curriculum.model.RefreshToken
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.time.Instant
import java.util.UUID

@Repository
interface RefreshTokenRepository : JpaRepository<RefreshToken, UUID> {
    fun findByTokenHash(tokenHash: String): RefreshToken?

    fun findAllByUserId(userId: UUID): List<RefreshToken>

    @Modifying(clearAutomatically = true)
    @Query(
        """
        UPDATE RefreshToken t SET t.revoked = true
        WHERE t.tokenHash = :hash AND t.revoked = false AND t.expiredAt > :now
    """
    )
    fun revokeIfActive(@Param("hash") hash: String, @Param("now") now: Instant): Int

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
        """
        UPDATE RefreshToken t SET t.revoked = true
        WHERE t.userId = :userId AND t.revoked = false
    """
    )
    fun revokeAllByUserId(@Param("userId") userId: UUID): Int
}
