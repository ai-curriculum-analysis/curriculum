package edu.ifsp.curriculum.service.analysis

import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component

@Component
class AnalysisWorker(
    private val analysisService: AnalysisService,
) {
    @Scheduled(fixedDelay = 5_000)
    fun poll() {
        analysisService.processNextQueued()
    }
}
