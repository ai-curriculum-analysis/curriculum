package edu.ifsp.curriculum.service.analysis

import org.slf4j.LoggerFactory
import edu.ifsp.curriculum.config.GroqProps
import edu.ifsp.curriculum.model.ResumeAnalysis
import edu.ifsp.curriculum.model.ResumeStatus
import edu.ifsp.curriculum.dto.response.ResumeAnalysisResponse
import edu.ifsp.curriculum.dto.response.ResumeStatusEvent
import edu.ifsp.curriculum.dto.response.ResumeSummaryResponse
import edu.ifsp.curriculum.exception.ResumeNotFoundException
import edu.ifsp.curriculum.repository.ResumeAnalysisRepository
import edu.ifsp.curriculum.repository.ResumeRepository
import edu.ifsp.curriculum.service.ai.AiRateLimitGate
import edu.ifsp.curriculum.service.ai.AiRateLimitedException
import edu.ifsp.curriculum.service.ai.AnalysisInput
import edu.ifsp.curriculum.service.ai.AnalysisPromptBuilder
import edu.ifsp.curriculum.service.ai.AnalysisProvider
import edu.ifsp.curriculum.service.ai.AnalysisResult
import edu.ifsp.curriculum.service.ai.RequirementInput
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate
import org.springframework.web.server.ResponseStatusException
import tools.jackson.databind.ObjectMapper
import java.util.UUID

@Service
class AnalysisService(
    private val resumeRepository: ResumeRepository,
    private val analysisRepository: ResumeAnalysisRepository,
    private val promptBuilder: AnalysisPromptBuilder,
    private val analysisProvider: AnalysisProvider,
    private val statusStream: ResumeStatusStreamService,
    private val groqProps: GroqProps,
    private val objectMapper: ObjectMapper,
    private val tx: TransactionTemplate,
    private val rateLimitGate: AiRateLimitGate,
) {

    private val log = LoggerFactory.getLogger(javaClass)

    fun processNextQueued(): Boolean {
        // Sem orçamento de tokens no provedor: deixa o currículo na fila e tenta no próximo ciclo
        if (!rateLimitGate.canStart()) return false

        val claimed = claimNextQueued() ?: return false

        statusStream.publish(
            ResumeStatusEvent(
                claimed.jobId,
                claimed.resumeId,
                ResumeStatus.PROCESSING,
            )
        )

        try {
            val prompt = promptBuilder.build(claimed.input)
            val aiResult = analysisProvider.analyze(prompt)
            validateResult(claimed.input, aiResult)
            val result = enrichResult(claimed.input, aiResult)

            if (saveSucess(claimed.resumeId, result)) {
                statusStream.publish(
                    ResumeStatusEvent(
                        claimed.jobId,
                        claimed.resumeId,
                        ResumeStatus.COMPLETED,
                    )
                )
            }
        } catch (ex: AiRateLimitedException) {
            log.warn(
                "Rate limit reached while analysing resume {}; returning it to the queue (retry in {})",
                claimed.resumeId, ex.retryAfter,
            )
            if (returnToQueue(claimed.resumeId)) {
                statusStream.publish(
                    ResumeStatusEvent(
                        claimed.jobId,
                        claimed.resumeId,
                        ResumeStatus.QUEUED,
                    )
                )
            }
        } catch (ex: Exception) {
            log.error("Failed to analyse resume {}", claimed.resumeId, ex)
            if (markFailed(claimed.resumeId)) {
                statusStream.publish(
                    ResumeStatusEvent(
                        claimed.jobId,
                        claimed.resumeId,
                        ResumeStatus.FAILED,
                    )
                )
            }
        }

        return true
    }

    @Transactional(readOnly = true)
    fun getAnalysis(ownerId: UUID, resumeId: UUID): ResumeAnalysisResponse {
        val resume = resumeRepository.findByIdAndJobOwnerId(resumeId, ownerId)
            ?: throw ResumeNotFoundException()

        val saved = analysisRepository.findByResumeIdAndResumeJobOwnerId(resumeId, ownerId)
        val result = saved?.let { objectMapper.readValue(it.resultJson, AnalysisResult::class.java) }

        return ResumeAnalysisResponse(
            resumeId = resume.id!!,
            status = resume.status,
            modelUsed = saved?.modelUsed,
            analysedAt = saved?.createdAt,
            result = result,
        )
    }

    fun retry(ownerId: UUID, resumeId: UUID): ResumeSummaryResponse {
        val retried = tx.execute {
            val resume = resumeRepository.findByIdAndJobOwnerId(resumeId, ownerId)
                ?: throw ResumeNotFoundException()

            if (resume.extractedText.isNullOrBlank()) {
                throw ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Resume has no extractable text to analyse",
                )
            }

            val updated = resumeRepository.transitionStatus(
                id = resumeId,
                expectedStatus = ResumeStatus.FAILED,
                newStatus = ResumeStatus.QUEUED,
            )

            if (updated == 0) {
                throw ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only failed resumes can be retried",
                )
            }

            analysisRepository.deleteByResumeId(resumeId)

            RetriedResume(
                jobId = resume.job.id!!,
                summary = ResumeSummaryResponse(
                    id = resumeId,
                    originalFilename = resume.originalFilename,
                    status = ResumeStatus.QUEUED,
                    pageCount = resume.pageCount,
                    createdAt = resume.createdAt,
                ),
            )
        }!!

        statusStream.publish(
            ResumeStatusEvent(
                jobId = retried.jobId,
                resumeId = resumeId,
                status = ResumeStatus.QUEUED,
            )
        )

        return retried.summary
    }

    private fun claimNextQueued(): ClaimedResume? =
        tx.execute {
            val resume = resumeRepository.findFirstByStatusOrderByCreatedAtAsc(ResumeStatus.QUEUED)
                ?: return@execute null

            val resumeId = resume.id!!
            val text = resume.extractedText

            if (text.isNullOrBlank()) {
                resumeRepository.transitionStatus(resumeId, ResumeStatus.QUEUED, ResumeStatus.NO_TEXT)
                return@execute null
            }

            val updated = resumeRepository.transitionStatus(
                id = resumeId,
                expectedStatus = ResumeStatus.QUEUED,
                newStatus = ResumeStatus.PROCESSING
            )

            if (updated == 0) return@execute null

            val job = resume.job
            val requirements = job.requirements.map { req ->
                RequirementInput(
                    id = req.id!!.toString(),
                    description = req.description,
                    mandatory = req.mandatory
                )
            }

            ClaimedResume(
                jobId = job.id!!,
                resumeId = resumeId,
                input = AnalysisInput(
                    resumeText = text,
                    jobTitle = job.title,
                    jobDescription = job.description,
                    requirements = requirements,
                ),
            )
        }

    private fun validateResult(input: AnalysisInput, result: AnalysisResult) {
        val expectedIds = input.requirements.map { it.id }.toSet()
        val returnedIds = result.requirements.map { it.requirementId }

        require(returnedIds.size == returnedIds.toSet().size) {
            "[AnalysisService] Ai returned duplicate requirementIds"
        }
        require(returnedIds.toSet() == expectedIds) {
            "[AnalysisService] Ai requirementIds mismatch. expected=$expectedIds, returned=${returnedIds.toSet()}"
        }
    }

    private fun enrichResult(input: AnalysisInput, result: AnalysisResult): AnalysisResult {
        val descriptions = input.requirements.associate { it.id to it.description }
        return result.copy(
            requirements = result.requirements.map {
                it.copy(requirement = descriptions.getValue(it.requirementId))
            },
        )
    }

    private fun saveSucess(resumeId: UUID, result: AnalysisResult): Boolean =
        tx.execute {
            val updated = resumeRepository.transitionStatus(
                id = resumeId,
                expectedStatus = ResumeStatus.PROCESSING,
                newStatus = ResumeStatus.COMPLETED
            )

            if (updated == 0) {
                return@execute false
            }

            analysisRepository.deleteByResumeId(resumeId)
            analysisRepository.save(
                ResumeAnalysis(
                    resume = resumeRepository.getReferenceById(resumeId),
                    modelUsed = groqProps.model,
                    resultJson = objectMapper.writeValueAsString(result),
                ),
            )
            true
        }

    private fun markFailed(resumeId: UUID): Boolean =
        tx.execute {
            resumeRepository.transitionStatus(
                id = resumeId,
                expectedStatus = ResumeStatus.PROCESSING,
                newStatus = ResumeStatus.FAILED,
            ) > 0
        }

    private fun returnToQueue(resumeId: UUID): Boolean =
        tx.execute {
            resumeRepository.transitionStatus(
                id = resumeId,
                expectedStatus = ResumeStatus.PROCESSING,
                newStatus = ResumeStatus.QUEUED,
            ) > 0
        }

    private data class ClaimedResume(
        val jobId: UUID,
        val resumeId: UUID,
        val input: AnalysisInput,
    )

    private data class RetriedResume(
        val jobId: UUID,
        val summary: ResumeSummaryResponse,
    )
}
