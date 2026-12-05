package edu.ifsp.curriculum.service

import edu.ifsp.curriculum.dto.response.MeResponse
import edu.ifsp.curriculum.model.User
import edu.ifsp.curriculum.repository.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

@Service
class UserService(private val repo: UserRepository) {
    fun requireUser(id: UUID): User =
        repo.findById(id)
            .orElseThrow {
                ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found",
                )
            }

    fun me(id: UUID): MeResponse {
        val user = requireUser(id)

        return MeResponse(
            user.id!!,
            user.name,
            user.email,
        )
    }
}
