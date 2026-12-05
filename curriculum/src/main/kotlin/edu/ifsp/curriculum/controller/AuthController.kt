package edu.ifsp.curriculum.controller

import edu.ifsp.curriculum.dto.request.LoginRequest
import edu.ifsp.curriculum.dto.request.RefreshTokenRequest
import edu.ifsp.curriculum.dto.request.RegisterRequest
import edu.ifsp.curriculum.service.AuthService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/auth")
class AuthController(private val auth: AuthService) {
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    fun register(@Valid @RequestBody req: RegisterRequest) = auth.register(req)

    @PostMapping("/login")
    fun login(@Valid @RequestBody req: LoginRequest) = auth.login(req)

    @PostMapping("/refresh")
    fun refresh(@Valid @RequestBody req: RefreshTokenRequest) = auth.refresh(req)
}
