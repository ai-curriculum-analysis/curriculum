import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JobForm } from '@/components/job-form'
import { setAuthTokens, clearAuthTokens } from '@/lib/auth-storage'
import { JobsListPage } from '@/pages/jobs-list-page'
import {
  cleanupViews,
  clickButton,
  flushAsync,
  renderView,
  setNativeValue,
  submitForm,
} from '@/test/test-utils'
import type { JobRequest } from '@/types/api'

describe('Jobs CRUD and JobForm', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanupViews()
    clearAuthTokens()
  })

  it('validates JobForm, adds optional requirement and submits payload', async () => {
    const onSubmit = vi.fn<(payload: JobRequest) => Promise<void>>(
      async () => undefined,
    )
    const onCancel = vi.fn()

    const view = await renderView(
      <JobForm
        heading="Nova vaga"
        subheading="Preencha os campos"
        submitLabel="Criar vaga"
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    )

    const form = view.container.querySelector('form') as HTMLFormElement
    await submitForm(form)

    expect(view.container.textContent).toContain(
      'O título da vaga é obrigatório.',
    )
    expect(onSubmit).not.toHaveBeenCalled()

    const titleInput = view.container.querySelector(
      '#job-title',
    ) as HTMLInputElement
    const descTextarea = view.container.querySelector(
      '#job-description',
    ) as HTMLTextAreaElement
    const req1Input = view.container.querySelector(
      'input[aria-label="Requisito 1"]',
    ) as HTMLInputElement

    await setNativeValue(titleInput, '  Dev Kotlin Senior  ')
    await setNativeValue(descTextarea, 'Atuar no time de plataforma')
    await setNativeValue(req1Input, 'Kotlin e Spring Boot')

    const addButton = Array.from(view.container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Adicionar requisito'),
    ) as HTMLButtonElement
    await clickButton(addButton)

    const req2Input = view.container.querySelector(
      'input[aria-label="Requisito 2"]',
    ) as HTMLInputElement
    await setNativeValue(req2Input, 'Docker e Kubernetes')

    const checkboxes = view.container.querySelectorAll(
      'input[type="checkbox"]',
    ) as NodeListOf<HTMLInputElement>
    expect(checkboxes.length).toBe(2)
    await clickButton(checkboxes[1])

    await submitForm(form)
    await flushAsync()

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Dev Kotlin Senior',
      description: 'Atuar no time de plataforma',
      requirements: [
        { description: 'Kotlin e Spring Boot', mandatory: true },
        { description: 'Docker e Kubernetes', mandatory: false },
      ],
    })
  })

  it('lists paginated jobs and deletes a job after confirmation', async () => {
    setAuthTokens({ accessToken: 'tok', refreshToken: 'ref' })

    let jobs = [
      {
        id: 'job-1',
        title: 'Engenheiro de Dados',
        createdAt: '2026-12-01T12:00:00Z',
        updatedAt: '2026-12-01T12:00:00Z',
      },
      {
        id: 'job-2',
        title: 'Analista QA',
        createdAt: '2026-12-02T12:00:00Z',
        updatedAt: '2026-12-02T12:00:00Z',
      },
    ]

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.includes('/api/jobs') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            content: jobs,
            page: 0,
            size: 10,
            totalElements: jobs.length,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.endsWith('/api/jobs/job-1') && init?.method === 'DELETE') {
        jobs = jobs.filter((j) => j.id !== 'job-1')
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 404 })
    })

    const view = await renderView(
      <MemoryRouter>
        <JobsListPage />
      </MemoryRouter>,
    )
    await flushAsync()

    expect(view.container.textContent).toContain('Engenheiro de Dados')
    expect(view.container.textContent).toContain('Analista QA')

    const deleteBtn = view.container.querySelector(
      'button[aria-label="Excluir Engenheiro de Dados"]',
    ) as HTMLButtonElement
    await clickButton(deleteBtn)

    const confirmBtn = Array.from(view.container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Sim, excluir'),
    ) as HTMLButtonElement
    await clickButton(confirmBtn)
    await flushAsync()

    expect(view.container.textContent).not.toContain('Engenheiro de Dados')
    expect(view.container.textContent).toContain('Analista QA')
  })
})
