package edu.ifsp.curriculum.service

import edu.ifsp.curriculum.dto.request.JobRequest
import edu.ifsp.curriculum.dto.request.RequirementDraft
import edu.ifsp.curriculum.dto.response.JobDetailResponse
import edu.ifsp.curriculum.dto.response.JobSummaryResponse
import edu.ifsp.curriculum.dto.response.PageResponse
import edu.ifsp.curriculum.exception.JobNotFoundException
import edu.ifsp.curriculum.mapper.toDetail
import edu.ifsp.curriculum.mapper.toSummary
import edu.ifsp.curriculum.model.Job
import edu.ifsp.curriculum.repository.JobRepository
import edu.ifsp.curriculum.repository.ResumeAnalysisRepository
import edu.ifsp.curriculum.repository.ResumeRepository
import org.springframework.data.domain.Pageable
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
@Transactional
class JobService(
    private val userService: UserService,
    private val jobRepository: JobRepository,
    private val resumeRepository: ResumeRepository,
    private val resumeAnalysisRepository: ResumeAnalysisRepository,
) {
    fun create(ownerId: UUID, command: JobRequest): JobDetailResponse {
        val owner = userService.requireUser(ownerId)

        val job = Job(
            owner = owner,
            title = command.title.trim(),
            description = command.description.trim(),
        )

        job.replaceRequirements(command.requirements.cleaned())

        return jobRepository.saveAndFlush(job).toDetail()
    }

    @Transactional(readOnly = true)
    fun list(ownerId: UUID, pageable: Pageable): PageResponse<JobSummaryResponse> =
        PageResponse.from(
            jobRepository
                .findAllByOwnerIdOrderByCreatedAtDesc(ownerId, pageable)
                .map { it.toSummary() }
        )

    @Transactional(readOnly = true)
    fun get(ownerId: UUID, jobId: UUID): JobDetailResponse =
        findOwned(ownerId, jobId).toDetail()

    fun update(ownerId: UUID, jobId: UUID, command: JobRequest): JobDetailResponse {
        val job = findOwned(ownerId, jobId)
        job.title = command.title.trim()
        job.description = command.description.trim()
        job.replaceRequirements(command.requirements.cleaned())

        return jobRepository.saveAndFlush(job).toDetail()
    }

    fun delete(ownerId: UUID, jobId: UUID) {
        val job = findOwned(ownerId, jobId)

        resumeAnalysisRepository.deleteAllByJobId(jobId)

        resumeRepository.deleteAllByJobId(jobId)

        jobRepository.delete(job)
    }

    private fun findOwned(ownerId: UUID, jobId: UUID): Job =
        jobRepository.findByIdAndOwnerId(jobId, ownerId) ?: throw JobNotFoundException()

    private fun List<RequirementDraft>.cleaned(): List<RequirementDraft> =
        map { it.copy(description = it.description.trim()) }
}
