import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { AnalysisResultView } from '@/components/analysis-result-view'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api-client'
import { getJobApi } from '@/lib/jobs-api'
import {
  fetchResumePdfBlobApi,
  getResumeAnalysisApi,
  retryResumeApi,
} from '@/lib/resumes-api'
import { subscribeJobResumeEvents } from '@/lib/sse-stream'
import type { JobDetailResponse, ResumeAnalysisResponse } from '@/types/api'

export function ResumeAnalysisPage() {
  const { jobId, resumeId } = useParams<{
    jobId?: string
    resumeId: string
  }>()

  const [analysis, setAnalysis] = useState<ResumeAnalysisResponse | null>(null)
  const [job, setJob] = useState<JobDetailResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [isOpeningPdf, setIsOpeningPdf] = useState(false)
  const [isRetrying, setIsRetrying] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!resumeId) return
      try {
        const [analysisRes, jobRes] = await Promise.all([
          getResumeAnalysisApi(resumeId),
          jobId ? getJobApi(jobId).catch(() => null) : Promise.resolve(null),
        ])

        if (!cancelled) {
          setAnalysis(analysisRes)
          if (jobRes) {
            setJob(jobRes)
          }
          setErrorMessage(null)
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar a análise do currículo.',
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
  }, [jobId, resumeId, reloadToken])

  const isPending =
    analysis?.status === 'QUEUED' || analysis?.status === 'PROCESSING'

  useEffect(() => {
    if (!jobId || !resumeId || !isPending) return

    const controller = new AbortController()
    void subscribeJobResumeEvents({
      jobId,
      signal: controller.signal,
      onStatusEvent: (event) => {
        if (event.resumeId !== resumeId) return
        setAnalysis((prev) =>
          prev ? { ...prev, status: event.status } : prev,
        )
        if (
          event.status === 'COMPLETED' ||
          event.status === 'FAILED' ||
          event.status === 'NO_TEXT'
        ) {
          setReloadToken((t) => t + 1)
        }
      },
    })

    return () => {
      controller.abort()
    }
  }, [jobId, resumeId, isPending])

  async function handleRetry() {
    if (!resumeId) return
    setIsRetrying(true)
    setErrorMessage(null)
    try {
      const updated = await retryResumeApi(resumeId)
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              status: updated.status,
              modelUsed: null,
              analysedAt: null,
              result: null,
            }
          : prev,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível reprocessar o currículo.',
      )
    } finally {
      setIsRetrying(false)
    }
  }

  async function handleOpenPdf() {
    if (!resumeId) return
    setIsOpeningPdf(true)
    try {
      const blob = await fetchResumePdfBlobApi(resumeId)
      const objectUrl = URL.createObjectURL(blob)
      window.open(objectUrl, '_blank', 'noopener,noreferrer')
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível abrir o PDF do currículo.',
      )
    } finally {
      setIsOpeningPdf(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            to={jobId ? `/jobs/${jobId}` : '/'}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            <span>{job ? `Voltar para ${job.title}` : 'Voltar'}</span>
          </Link>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Análise do Currículo
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            isDisabled={isLoading}
            onPress={() => {
              setIsLoading(true)
              setReloadToken((t) => t + 1)
            }}
          >
            <RefreshCw className="size-4" />
            <span>Atualizar</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isDisabled={isOpeningPdf || !resumeId}
            onPress={() => void handleOpenPdf()}
          >
            <ExternalLink className="size-4" />
            <span>Abrir PDF</span>
          </Button>
        </div>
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

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          <span>Carregando análise de IA...</span>
        </div>
      ) : analysis ? (
        <AnalysisResultView
          analysis={analysis}
          jobRequirements={job?.requirements}
          onRetry={() => void handleRetry()}
          isRetrying={isRetrying}
        />
      ) : null}
    </div>
  )
}
