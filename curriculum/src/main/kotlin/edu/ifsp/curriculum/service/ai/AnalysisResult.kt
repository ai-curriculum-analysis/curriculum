package edu.ifsp.curriculum.service.ai

data class AnalysisResult(
    val requirements: List<RequirementAnalysis>,
    val highlights: List<String>,
    val clarifications: List<String>,
    val interviewQuestions: List<String>,
    val documentAlerts: List<String>,
)

data class RequirementAnalysis(
    val requirementId: String,
    // A IA não envia este campo; o AnalysisService preenche a partir dos requisitos da vaga
    val requirement: String = "",
    val status: RequirementStatus,
    val evidence: String?,
    val justification: String,
)

enum class RequirementStatus {
    IDENTIFIED,
    PARTIALLY_IDENTIFIED,
    NOT_IDENTIFIED,
    INCONCLUSIVE,
}
