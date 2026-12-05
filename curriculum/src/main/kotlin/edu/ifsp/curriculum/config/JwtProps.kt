package edu.ifsp.curriculum.config

import org.springframework.boot.context.properties.ConfigurationProperties
import java.time.Duration

@ConfigurationProperties("spring.jwt")
data class JwtProps(
    val secret: String,
    val accessTtl: Duration = Duration.ofMinutes(15),
)
