package edu.ifsp.curriculum.service.analysis

import edu.ifsp.curriculum.dto.response.ResumeStatusEvent
import edu.ifsp.curriculum.exception.JobNotFoundException
import edu.ifsp.curriculum.repository.JobRepository
import org.springframework.stereotype.Service
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList

@Service
class ResumeStatusStreamService(
    private val jobRepository: JobRepository,
) {

    private val emittersByJob = ConcurrentHashMap<UUID, CopyOnWriteArrayList<SseEmitter>>()

    fun subscribe(ownerId: UUID, jobId: UUID): SseEmitter {
        if (!jobRepository.existsByIdAndOwnerId(jobId, ownerId)) {
            throw JobNotFoundException()
        }

        val emitter = SseEmitter(TIMEOUT_MS)
        val list = emittersByJob.computeIfAbsent(jobId) { CopyOnWriteArrayList() }
        list.add(emitter)

        val cleanup = Runnable { removeEmitter(jobId, emitter) }
        emitter.onCompletion(cleanup)
        emitter.onTimeout {
            emitter.complete()
            removeEmitter(jobId, emitter)
        }
        emitter.onError { removeEmitter(jobId, emitter) }

        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"))
        } catch (ex: Exception) {
            removeEmitter(jobId, emitter)
        }

        return emitter
    }

    fun publish(event: ResumeStatusEvent) {
        val list = emittersByJob[event.jobId] ?: return
        val dead = mutableListOf<SseEmitter>()

        for (emitter in list) {
            try {
                emitter.send(
                    SseEmitter.event()
                        .name("event-status")
                        .data(event)
                )
            } catch (ex: Exception) {
                dead.add(emitter)
            }
        }

        dead.forEach { removeEmitter(event.jobId, it) }
    }

    private fun removeEmitter(jobId: UUID, emitter: SseEmitter) {
        emittersByJob.computeIfPresent(jobId) { _, list ->
            list.remove(emitter)
            list.ifEmpty { null }
        }
    }

    private companion object {
        const val TIMEOUT_MS = 5 * 60 * 1_000L
    }
}
