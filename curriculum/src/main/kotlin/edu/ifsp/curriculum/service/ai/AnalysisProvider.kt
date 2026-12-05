package edu.ifsp.curriculum.service.ai

interface AnalysisProvider {
    fun analyze(prompt: AnalysisPrompt): AnalysisResult
}
