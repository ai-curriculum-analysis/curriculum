package edu.ifsp.curriculum.service

import edu.ifsp.curriculum.dto.response.PageResponse
import edu.ifsp.curriculum.dto.response.ResumeSummaryResponse
import edu.ifsp.curriculum.dto.response.UploadRejectReason
import edu.ifsp.curriculum.dto.response.UploadResumeResultResponse
import edu.ifsp.curriculum.dto.response.UploadResumesResponse
import edu.ifsp.curriculum.exception.JobNotFoundException
import edu.ifsp.curriculum.exception.ResumeNotFoundException
import edu.ifsp.curriculum.model.Job
import edu.ifsp.curriculum.model.Resume
import edu.ifsp.curriculum.model.ResumeStatus
import edu.ifsp.curriculum.repository.JobRepository
import edu.ifsp.curriculum.repository.ResumeAnalysisRepository
import edu.ifsp.curriculum.repository.ResumeRepository
import edu.ifsp.curriculum.repository.ResumeSummaryView
import org.springframework.data.domain.Pageable
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.multipart.MultipartFile
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

@Service
@Transactional
class ResumeService(
    private val resumeRepository: ResumeRepository,
    private val jobRepository: JobRepository,
    private val resumeAnalysisRepository: ResumeAnalysisRepository,
    private val pdfTextExtractor: PdfTextExtractor,
) {
    fun upload(ownerId: UUID, jobId: UUID, files: List<MultipartFile>): UploadResumesResponse {
        if (files.isEmpty()) {
            throw ResponseStatusException(HttpStatus.BAD_REQUEST)
        }

        if (files.size > MAX_FILES_PER_REQUEST) {
            throw ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Too many files (max ${MAX_FILES_PER_REQUEST})",
            )
        }

        requireOwnedJob(ownerId, jobId)
        val job = jobRepository.getReferenceById(jobId)
        return UploadResumesResponse(files.map { processFile(job, it) })
    }

    @Transactional(readOnly = true)
    fun list(
        ownerId: UUID,
        jobId: UUID,
        pageable: Pageable,
    ): PageResponse<ResumeSummaryResponse> {
        requireOwnedJob(ownerId, jobId)

        return PageResponse.from(
            resumeRepository
                .findAllByJobIdAndJobOwnerIdOrderByCreatedAtDesc(
                    jobId,
                    ownerId,
                    pageable,
                )
                .map { it.toResponse() }
        )
    }

    @Transactional(readOnly = true)
    fun getPdf(ownerId: UUID, resumeId: UUID): ResumePdf {
        val resume = findOwned(ownerId, resumeId)

        return ResumePdf(resume.originalFilename, resume.pdfContent)
    }

    fun delete(ownerId: UUID, resumeId: UUID) {
        val resume = findOwned(ownerId, resumeId)
        resumeAnalysisRepository.deleteByResumeId(resumeId)
        resumeRepository.delete(resume)
    }

    private fun processFile(job: Job, file: MultipartFile): UploadResumeResultResponse {
        val filename = sanitizeFilename(file.originalFilename)

        if (file.isEmpty) {
            return rejected(filename, UploadRejectReason.EMPTY_FILE)
        }

        if (file.size > MAX_FILE_BYTES) {
            return rejected(filename, UploadRejectReason.FILE_TOO_LARGE)
        }

        val bytes = file.bytes

        if (!bytes.hasPdfSignature()) {
            return rejected(filename, UploadRejectReason.NOT_A_PDF)
        }

        return when (val extraction = pdfTextExtractor.extract(bytes, MAX_PAGES)) {
            is PdfExtraction.Failure -> rejected(filename, extraction.reason)

            is PdfExtraction.Success -> {
                val status = if (extraction.text.length < MIN_TEXT_CHARS) {
                    ResumeStatus.NO_TEXT
                } else {
                    ResumeStatus.QUEUED
                }

                val saved = resumeRepository.saveAndFlush(
                    Resume(
                        job = job,
                        originalFilename = filename,
                        status = status,
                        pageCount = extraction.pageCount,
                        extractedText = extraction.text.ifEmpty { null },
                        pdfContent = bytes,
                    ),
                )

                UploadResumeResultResponse(filename, saved.toResponse(), null)
            }
        }
    }

    private fun rejected(filename: String, reason: UploadRejectReason): UploadResumeResultResponse =
        UploadResumeResultResponse(filename = filename, resume = null, rejectionReason = reason)

    private fun requireOwnedJob(ownerId: UUID, jobId: UUID) {
        if (!jobRepository.existsByIdAndOwnerId(jobId, ownerId)) {
            throw JobNotFoundException()
        }
    }

    private fun findOwned(ownerId: UUID, resumeId: UUID): Resume =
        resumeRepository.findByIdAndJobOwnerId(resumeId, ownerId) ?: throw ResumeNotFoundException()

    private fun sanitizeFilename(raw: String?): String =
        raw.orEmpty()
            .substringAfterLast('/')
            .substringAfterLast('\\')
            .filter { !it.isISOControl() }
            .trim()
            .take(255)
            .ifBlank { "resume.pdf" }

    private fun ByteArray.hasPdfSignature(): Boolean =
        size >= 5 && String(this, 0, 5, Charsets.ISO_8859_1) == "%PDF-"

    private fun Resume.toResponse() = ResumeSummaryResponse(
        id = id!!,
        originalFilename = originalFilename,
        status = status,
        pageCount = pageCount,
        createdAt = createdAt,
    )

    private fun ResumeSummaryView.toResponse() = ResumeSummaryResponse(
        id = id,
        originalFilename = originalFilename,
        status = status,
        pageCount = pageCount,
        createdAt = createdAt,
    )

    private companion object {
        const val MAX_FILES_PER_REQUEST = 20
        const val MAX_FILE_BYTES = 10L * 1024 * 1024
        const val MAX_PAGES = 5
        const val MIN_TEXT_CHARS = 200
    }
}
