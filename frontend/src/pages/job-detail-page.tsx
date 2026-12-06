import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Pencil,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { JobResumesSection } from '@/components/job-resumes-section'
import { ApiError } from '@/lib/api-client'
import { deleteJobApi, getJobApi } from '@/lib/jobs-api'
import type { JobDetailResponse } from '@/types/api'

export function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()

  const [job, setJob] = useState<JobDetailResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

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
              : 'Não foi possível carregar os detalhes da vaga.',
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

  async function handleDelete() {
    if (!jobId) return
    setIsDeleting(true)
    setErrorMessage(null)
    try {
      await deleteJobApi(jobId)
      navigate('/', { replace: true })
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível excluir a vaga.',
      )
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" />
        <span>Carregando detalhes da vaga...</span>
      </div>
    )
  }

  if (errorMessage && !job) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span>Voltar para vagas</span>
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      </div>
    )
  }

  if (!job) return null

  const sortedRequirements = [...job.requirements].sort(
    (a, b) => a.position - b.position,
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span>Voltar para vagas</span>
        </Link>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{job.title}</CardTitle>
          <CardDescription>
            Criada em{' '}
            {new Intl.DateTimeFormat('pt-BR', {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(new Date(job.createdAt))}
          </CardDescription>
          <CardAction>
            {confirmingDelete ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  isDisabled={isDeleting}
                  onPress={() => void handleDelete()}
                >
                  {isDeleting ? 'Excluindo...' : 'Confirmar exclusão'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  isDisabled={isDeleting}
                  onPress={() => setConfirmingDelete(false)}
                >
                  Cancelar
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onPress={() => navigate(`/jobs/${job.id}/edit`)}
                >
                  <Pencil className="size-4" />
                  <span>Editar</span>
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onPress={() => setConfirmingDelete(true)}
                >
                  <Trash2 className="size-4" />
                  <span>Excluir</span>
                </Button>
              </div>
            )}
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              Descrição da vaga
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {job.description}
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Requisitos avaliados ({sortedRequirements.length})
            </h2>
            <ul className="space-y-2">
              {sortedRequirements.map((req) => (
                <li
                  key={req.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border bg-muted/20 px-4 py-2.5 text-sm"
                >
                  <span className="text-foreground">{req.description}</span>
                  <Badge variant={req.mandatory ? 'default' : 'secondary'}>
                    {req.mandatory ? 'Obrigatório' : 'Desejável'}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <JobResumesSection jobId={job.id} />
    </div>
  )
}
