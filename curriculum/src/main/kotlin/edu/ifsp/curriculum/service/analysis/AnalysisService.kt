package edu.ifsp.curriculum.service.analysis

import org.slf4j.LoggerFactory
import edu.ifsp.curriculum.config.GroqProps
import edu.ifsp.curriculum.model.ResumeAnalysis
import edu.ifsp.curriculum.model.ResumeStatus
import edu.ifsp.curriculum.dto.response.ResumeAnalysisResponse
import edu.ifsp.curriculum.dto.response.ResumeStatusEvent
import edu.ifsp.curriculum.exception.ResumeNotFoundException
import edu.ifsp.curriculum.repository.ResumeAnalysisRepository
import edu.ifsp.curriculum.repository.ResumeRepository
import edu.ifsp.curriculum.service.ai.AnalysisInput
import edu.ifsp.curriculum.service.ai.AnalysisPromptBuilder
import edu.ifsp.curriculum.service.ai.AnalysisProvider
import edu.ifsp.curriculum.service.ai.AnalysisResult
import edu.ifsp.curriculum.service.ai.RequirementInput
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate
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
) {

    private val log = LoggerFactory.getLogger(javaClass)

    fun processNextQueued(): Boolean {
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
            val result = analysisProvider.analyze(prompt)
            validateResult(claimed.input, result)

            if (saveSucess(claimed.resumeId, result)) {
                statusStream.publish(
                    ResumeStatusEvent(
                        claimed.jobId,
                        claimed.resumeId,
                        ResumeStatus.COMPLETED,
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

    private data class ClaimedResume(
        val jobId: UUID,
        val resumeId: UUID,
        val input: AnalysisInput,
    )
}
