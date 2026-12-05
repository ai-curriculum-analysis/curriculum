package edu.ifsp.curriculum.controller

import edu.ifsp.curriculum.config.Pagination
import edu.ifsp.curriculum.dto.request.JobRequest
import edu.ifsp.curriculum.dto.response.JobDetailResponse
import edu.ifsp.curriculum.dto.response.JobSummaryResponse
import edu.ifsp.curriculum.dto.response.PageResponse
import edu.ifsp.curriculum.service.JobService
import jakarta.validation.Valid
import org.springframework.data.domain.Pageable
import org.springframework.data.web.PageableDefault
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.servlet.support.ServletUriComponentsBuilder
import java.util.UUID


@RestController
@RequestMapping("/api/jobs")
class JobController(
    private val jobService: JobService,
) {
    @PostMapping
    fun create(
        @AuthenticationPrincipal jwt: Jwt,
        @Valid @RequestBody command: JobRequest,
    ): ResponseEntity<JobDetailResponse> {
        val ownerId = UUID.fromString(jwt.subject)
        val response = jobService.create(ownerId, command)

        val location = ServletUriComponentsBuilder
            .fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(response.id)
            .toUri()

        return ResponseEntity.created(location).body(response)
    }

    @GetMapping
    fun list(
        @AuthenticationPrincipal jwt: Jwt,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): ResponseEntity<PageResponse<JobSummaryResponse>> {
        val ownerId = UUID.fromString(jwt.subject)

        return ResponseEntity.ok(
            jobService.list(ownerId, Pagination.of(page, size))
        )
    }

    @GetMapping("/{jobId}")
    fun get(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable jobId: UUID,
    ): ResponseEntity<JobDetailResponse> {
        val ownerId = UUID.fromString(jwt.subject)

        return ResponseEntity.ok(jobService.get(ownerId, jobId))
    }

    @PutMapping("/{jobId}")
    fun update(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable jobId: UUID,
        @Valid @RequestBody command: JobRequest,
    ): ResponseEntity<JobDetailResponse> {
        val ownerId = UUID.fromString(jwt.subject)

        return ResponseEntity.ok(
            jobService.update(
                ownerId,
                jobId,
                command,
            )
        )
    }

    @DeleteMapping("/{jobId}")
    fun delete(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable jobId: UUID,
    ): ResponseEntity<Void> {
        val ownerId = UUID.fromString(jwt.subject)

        jobService.delete(ownerId, jobId)

        return ResponseEntity.noContent().build()
    }
}
