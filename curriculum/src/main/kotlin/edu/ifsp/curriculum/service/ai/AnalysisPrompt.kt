package edu.ifsp.curriculum.service.ai

data class AnalysisPrompt(
    val systemInstructions: String,
    val userMessage: String,
)
