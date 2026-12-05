package edu.ifsp.curriculum.model

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.util.UUID
import java.time.Instant

@Entity
@Table(name = "refresh_tokens")
class RefreshToken(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @Column(nullable = false)
    val userId: UUID,

    @Column(nullable = false, unique = true)
    val tokenHash: String,

    @Column(nullable = false)
    val expiredAt: Instant,

    @Column(nullable = false)
    var revoked: Boolean = false,
)
