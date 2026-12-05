package edu.ifsp.curriculum.service.ai

data class AnalysisInput(
    val resumeText: String,
    val jobTitle: String,
    val jobDescription: String,
    val requirements: List<RequirementInput>
)

data class RequirementInput(
    val id: String,
    val description: String,
    val mandatory: Boolean,
)
