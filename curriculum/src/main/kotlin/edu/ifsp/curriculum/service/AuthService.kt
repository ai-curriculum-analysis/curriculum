package edu.ifsp.curriculum.service

import edu.ifsp.curriculum.dto.request.LoginRequest
import edu.ifsp.curriculum.dto.request.RefreshTokenRequest
import edu.ifsp.curriculum.dto.request.RegisterRequest
import edu.ifsp.curriculum.dto.response.TokenResponse
import edu.ifsp.curriculum.model.User
import edu.ifsp.curriculum.repository.UserRepository
import edu.ifsp.curriculum.util.NameNormalizer
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException

@Service
class AuthService(
    private val repo: UserRepository,
    private val encoder: PasswordEncoder,
    private val tokens: TokenService,
    private val refreshTokens: RefreshTokenService,
) {
    private val dummyHash: String = requireNotNull(encoder.encode("dummy-password"))

    fun register(req: RegisterRequest) {
        val email = req.email.trim().lowercase()

        val name = NameNormalizer.normalize(req.name)

        if (repo.existsByEmail(email)) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered")
        }

        val hash = requireNotNull(encoder.encode(req.password))

        try {
            repo.saveAndFlush(
                User(
                    email = email,
                    name = name,
                    passwordHash = hash,
                )
            )
        } catch (ex: DataIntegrityViolationException) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered")
        }
    }

    fun login(req: LoginRequest): TokenResponse {
        val user = repo.findByEmail(req.email.trim().lowercase())
        val ok = encoder.matches(req.password, user?.passwordHash ?: dummyHash)

        if (user == null || !ok) {
            throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials")
        }

        return TokenResponse(tokens.access(user), refreshTokens.issue(user.id!!))
    }

    fun refresh(req: RefreshTokenRequest): TokenResponse {
        val userId = refreshTokens.consume(req.refreshToken)
        val user = repo.findById(userId)
            .orElseThrow { ResponseStatusException(HttpStatus.UNAUTHORIZED) }

        return TokenResponse(tokens.access(user), refreshTokens.issue(userId))
    }
}
