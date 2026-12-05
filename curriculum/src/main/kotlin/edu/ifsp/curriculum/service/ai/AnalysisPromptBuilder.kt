package edu.ifsp.curriculum.service.ai

interface AnalysisPromptBuilder {
    fun build(input: AnalysisInput): AnalysisPrompt
}
