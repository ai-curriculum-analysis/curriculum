import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnalysisResultView } from '@/components/analysis-result-view'
import { cleanupViews, clickButton, renderView } from '@/test/test-utils'
import type { ResumeAnalysisResponse } from '@/types/api'

describe('AnalysisResultView', () => {
  afterEach(() => {
    cleanupViews()
  })

  it('renders retry button when status is FAILED and triggers onRetry callback', async () => {
    const onRetry = vi.fn()
    const failedAnalysis: ResumeAnalysisResponse = {
      resumeId: 'r-failed',
      status: 'FAILED',
      modelUsed: null,
      analysedAt: null,
      result: null,
    }

    const view = await renderView(
      <AnalysisResultView analysis={failedAnalysis} onRetry={onRetry} />,
    )

    expect(view.container.textContent).toContain('Falhou')
    const retryBtn = Array.from(view.container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Tentar novamente'),
    ) as HTMLButtonElement

    expect(retryBtn).toBeDefined()
    await clickButton(retryBtn)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('renders pending message when resume is still QUEUED', async () => {
    const queuedAnalysis: ResumeAnalysisResponse = {
      resumeId: 'r-queued',
      status: 'QUEUED',
      modelUsed: null,
      analysedAt: null,
      result: null,
    }

    const view = await renderView(
      <AnalysisResultView analysis={queuedAnalysis} />,
    )

    expect(view.container.textContent).toContain('Na fila')
    expect(view.container.textContent).toContain(
      'O currículo aguarda na fila para ser processado pelo worker de IA.',
    )
  })

  it('renders completed AI analysis requirements, highlights, clarifications, interviewQuestions and documentAlerts', async () => {
    const completedAnalysis: ResumeAnalysisResponse = {
      resumeId: 'r-done',
      status: 'COMPLETED',
      modelUsed: 'openai/gpt-oss-120b',
      analysedAt: '2026-12-06T15:00:00Z',
      result: {
        requirements: [
          {
            requirementId: 'req-1',
            requirement: 'Experiência com Kotlin e Spring Boot',
            status: 'IDENTIFIED',
            evidence: '4 anos atuando com microsserviços Kotlin/Spring Boot',
            justification: 'Atende integralmente ao requisito técnico principal.',
          },
          {
            requirementId: 'req-2',
            requirement: 'Vivência com PostgreSQL avançado',
            status: 'PARTIALLY_IDENTIFIED',
            evidence: null,
            justification: 'Menciona bancos relacionais sem detalhar tuning.',
          },
        ],
        highlights: ['Liderança técnica de squad backend'],
        clarifications: ['Confirmar disponibilidade para modelo híbrido'],
        interviewQuestions: [
          'Como você estruturou transações assíncronas com Spring?',
        ],
        documentAlerts: ['Datas sobrepostas entre duas experiências em 2024'],
      },
    }

    const view = await renderView(
      <AnalysisResultView
        analysis={completedAnalysis}
        jobRequirements={[
          {
            id: 'req-1',
            description: 'Experiência com Kotlin e Spring Boot',
            mandatory: true,
            position: 0,
          },
          {
            id: 'req-2',
            description: 'Vivência com PostgreSQL avançado',
            mandatory: false,
            position: 1,
          },
        ]}
      />,
    )

    const text = view.container.textContent ?? ''
    expect(text).toContain('openai/gpt-oss-120b')
    expect(text).toContain('Experiência com Kotlin e Spring Boot')
    expect(text).toContain('Identificado')
    expect(text).toContain('Critério obrigatório')
    expect(text).toContain('4 anos atuando com microsserviços Kotlin/Spring Boot')
    expect(text).toContain('Parcialmente identificado')
    expect(text).toContain('Critério desejável')
    expect(text).toContain('Liderança técnica de squad backend')
    expect(text).toContain('Confirmar disponibilidade para modelo híbrido')
    expect(text).toContain(
      'Como você estruturou transações assíncronas com Spring?',
    )
    expect(text).toContain(
      'Datas sobrepostas entre duas experiências em 2024',
    )
  })
})
