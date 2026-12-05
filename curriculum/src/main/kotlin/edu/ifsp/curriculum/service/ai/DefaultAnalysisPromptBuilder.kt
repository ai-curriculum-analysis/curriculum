package edu.ifsp.curriculum.service.ai

import org.springframework.core.io.Resource
import org.springframework.core.io.support.ResourcePatternResolver
import org.springframework.stereotype.Component
import java.nio.charset.StandardCharsets

@Component
class DefaultAnalysisPromptBuilder(
    private val resourceResolver: ResourcePatternResolver,
) : AnalysisPromptBuilder {

    private val systemInstructions: String = loadSystemInstructions()

    override fun build(input: AnalysisInput): AnalysisPrompt {
        val requirementsBlock = input.requirements.joinToString("\n") { req ->
            val kind = if (req.mandatory) "OBRIGATÓRIO" else "DESEJÁVEL"
            "- [id=${req.id}] ($kind) ${req.description}"
        }

        val userMessage = """
            |<job>
            |Titulo: ${input.jobTitle}
            |Descrição: ${input.jobDescription}
            |Requisitos:
            |$requirementsBlock
            |</job>
            |
            |<resume>
            |${input.resumeText}
            |</resume>
        """.trimMargin()

        return AnalysisPrompt(
            systemInstructions = systemInstructions,
            userMessage = userMessage
        )
    }

    private fun loadSystemInstructions(): String {
        val prompts = loadMarkdownSection(PROMPTS_PATTERN)
        val skills = loadMarkdownSection(SKILLS_PATTERN)

        require(prompts.isNotBlank()) { "No prompt files found at $PROMPTS_PATTERN" }
        require(skills.isNotBlank()) { "No skill files found at $SKILLS_PATTERN" }

        return """
            |$prompts
            |
            |---
            |
            |# Skills
            |
            |$skills
        """.trimMargin()
    }

    private fun loadMarkdownSection(pattern: String): String =
        resourceResolver.getResources(pattern)
            .filter(Resource::isReadable)
            .sortedBy { it.filename.orEmpty() }
            .joinToString("\n\n---\n\n") { resource ->
                resource.getContentAsString(StandardCharsets.UTF_8).trim()
            }

    private companion object {
        const val PROMPTS_PATTERN = "classpath*:ai/prompts/*.md"
        const val SKILLS_PATTERN = "classpath*:ai/skills/*.md"
    }
}
