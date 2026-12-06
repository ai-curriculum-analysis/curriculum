package edu.ifsp.curriculum.controller

import edu.ifsp.curriculum.config.Pagination
import edu.ifsp.curriculum.dto.response.PageResponse
import edu.ifsp.curriculum.dto.response.ResumeAnalysisResponse
import edu.ifsp.curriculum.dto.response.ResumeSummaryResponse
import edu.ifsp.curriculum.dto.response.UploadResumesResponse
import edu.ifsp.curriculum.service.ResumeService
import edu.ifsp.curriculum.service.analysis.AnalysisService
import edu.ifsp.curriculum.service.analysis.ResumeStatusStreamService
import org.springframework.data.domain.Pageable
import org.springframework.data.web.PageableDefault
import org.springframework.http.CacheControl
import org.springframework.http.ContentDisposition
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter
import java.util.UUID


@RestController
@RequestMapping("/api")
class ResumeController(
    private val resumeService: ResumeService,
    private val analysisService: AnalysisService,
    private val statusStreamService: ResumeStatusStreamService,
) {
    @PostMapping("/jobs/{jobId}/resumes", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    fun upload(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable jobId: UUID,
        @RequestParam("files") files: List<MultipartFile>,
    ): ResponseEntity<UploadResumesResponse> {
        val response = resumeService.upload(
            UUID.fromString(jwt.subject),
            jobId,
            files,
        )

        val status = if (response.hasSuccessfulUploads) {
            HttpStatus.CREATED
        } else {
            HttpStatus.UNPROCESSABLE_CONTENT
        }

        return ResponseEntity.status(status).body(response)
    }

    @GetMapping("/jobs/{jobId}/resumes")
    fun list(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable jobId: UUID,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): ResponseEntity<PageResponse<ResumeSummaryResponse>> =
        ResponseEntity.ok(
            resumeService.list(
                UUID.fromString(jwt.subject),
                jobId,
                Pagination.of(page, size),
            )
        )

    @GetMapping("/resumes/{resumeId}/pdf")
    fun pdf(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable resumeId: UUID,
    ): ResponseEntity<ByteArray> {
        val pdf = resumeService.getPdf(UUID.fromString(jwt.subject), resumeId)

        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .cacheControl(CacheControl.noStore())
            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition
                    .inline()
                    .filename(pdf.filename, java.nio.charset.StandardCharsets.UTF_8)
                    .build()
                    .toString(),
            )
            .body(pdf.content)
    }

    @GetMapping("/jobs/{jobId}/resumes/events", produces = [MediaType.TEXT_EVENT_STREAM_VALUE])
    fun streamStatus(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable jobId: UUID,
    ): SseEmitter =
        statusStreamService.subscribe(
            UUID.fromString(jwt.subject),
            jobId,
        )

    @GetMapping("/resumes/{resumeId}/analysis")
    fun getAnalysis(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable resumeId: UUID,
    ): ResponseEntity<ResumeAnalysisResponse> =
        ResponseEntity.ok(
            analysisService.getAnalysis(UUID.fromString(jwt.subject), resumeId)
        )

    @PostMapping("/resumes/{resumeId}/retry")
    fun retry(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable resumeId: UUID,
    ): ResponseEntity<ResumeSummaryResponse> =
        ResponseEntity.ok(
            analysisService.retry(UUID.fromString(jwt.subject), resumeId)
        )

    @DeleteMapping("/resumes/{resumeId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(
        @AuthenticationPrincipal jwt: Jwt,
        @PathVariable resumeId: UUID,
    ) = resumeService.delete(UUID.fromString(jwt.subject), resumeId)
}
