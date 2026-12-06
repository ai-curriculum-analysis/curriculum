import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { JobForm } from '@/components/job-form'
import { ApiError } from '@/lib/api-client'
import { getJobApi, updateJobApi } from '@/lib/jobs-api'
import type { JobDetailResponse, JobRequest } from '@/types/api'

export function JobEditPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()

  const [job, setJob] = useState<JobDetailResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!jobId) return
      setIsLoading(true)
      setErrorMessage(null)
      try {
        const detail = await getJobApi(jobId)
        if (!cancelled) {
          setJob(detail)
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar os dados da vaga.',
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [jobId])

  async function handleSubmit(payload: JobRequest) {
    if (!jobId) return
    await updateJobApi(jobId, payload)
    navigate(`/jobs/${jobId}`)
  }

  const initialValues: JobRequest | undefined = job
    ? {
        title: job.title,
        description: job.description,
        requirements: [...job.requirements]
          .sort((a, b) => a.position - b.position)
          .map((req) => ({
            description: req.description,
            mandatory: req.mandatory,
          })),
      }
    : undefined

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        to={jobId ? `/jobs/${jobId}` : '/'}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        <span>Voltar</span>
      </Link>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          <span>Carregando vaga...</span>
        </div>
      ) : errorMessage || !job ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{errorMessage ?? 'Vaga não encontrada.'}</span>
        </div>
      ) : (
        <JobForm
          key={job.id}
          heading="Editar vaga"
          subheading="Atualize o título, descrição ou lista de requisitos desta vaga."
          submitLabel="Salvar alterações"
          initialValues={initialValues}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/jobs/${job.id}`)}
        />
      )}
    </div>
  )
}
