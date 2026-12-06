import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Loader2,
  Radio,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import { ResumeStatusBadge } from '@/components/resume-status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ApiError } from '@/lib/api-client'
import {
  deleteResumeApi,
  fetchResumePdfBlobApi,
  listResumesApi,
  REJECT_REASON_LABELS,
  retryResumeApi,
  UPLOAD_MAX_FILE_BYTES,
  UPLOAD_MAX_REQUEST_BYTES,
  uploadResumesApi,
} from '@/lib/resumes-api'
import { subscribeJobResumeEvents } from '@/lib/sse-stream'
import type {
  PageResponse,
  ResumeSummaryResponse,
  UploadResumeResultResponse,
} from '@/types/api'

const PAGE_SIZE = 15

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export interface JobResumesSectionProps {
  jobId: string
  onOpenAnalysis?: (resume: ResumeSummaryResponse) => void
}

export function JobResumesSection({
  jobId,
  onOpenAnalysis,
}: JobResumesSectionProps) {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [pageData, setPageData] =
    useState<PageResponse<ResumeSummaryResponse> | null>(null)
  const [page, setPage] = useState(0)
  const [reloadToken, setReloadToken] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [uploadResults, setUploadResults] = useState<
    UploadResumeResultResponse[] | null
  >(null)

  const [sseConnected, setSseConnected] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [openingPdfId, setOpeningPdfId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadResumes() {
      try {
        const res = await listResumesApi(jobId, page, PAGE_SIZE)
        if (!cancelled) {
          setPageData(res)
          setErrorMessage(null)
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Erro ao carregar currículos da vaga.',
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadResumes()

    return () => {
      cancelled = true
    }
  }, [jobId, page, reloadToken])

  useEffect(() => {
    const controller = new AbortController()

    void subscribeJobResumeEvents({
      jobId,
      signal: controller.signal,
      onConnected: () => setSseConnected(true),
      onDisconnected: () => setSseConnected(false),
      onStatusEvent: (event) => {
        setPageData((prev) => {
          if (!prev) return prev
          const exists = prev.content.some((r) => r.id === event.resumeId)
          if (!exists) return prev
          return {
            ...prev,
            content: prev.content.map((item) =>
              item.id === event.resumeId
                ? { ...item, status: event.status }
                : item,
            ),
          }
        })
      },
    })

    return () => {
      controller.abort()
    }
  }, [jobId])

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : []
    setUploadResults(null)
    setErrorMessage(null)

    const totalSize = files.reduce((acc, f) => acc + f.size, 0)
    if (totalSize > UPLOAD_MAX_REQUEST_BYTES) {
      setErrorMessage(
        'O tamanho total do envio excede o limite máximo de 200 MB.',
      )
      return
    }

    const oversized = files.find((f) => f.size > UPLOAD_MAX_FILE_BYTES)
    if (oversized) {
      setErrorMessage(
        `O arquivo "${oversized.name}" excede o limite individual de 15 MB.`,
      )
      return
    }

    setSelectedFiles(files)
  }

  async function handleUpload() {
    if (selectedFiles.length === 0) return
    setIsUploading(true)
    setErrorMessage(null)
    setUploadResults(null)

    try {
      const response = await uploadResumesApi(jobId, selectedFiles)
      setUploadResults(response.results)
      setSelectedFiles([])
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      const anyAccepted = response.results.some((r) => r.resume !== null)
      if (anyAccepted) {
        setIsLoading(true)
        setPage(0)
        setReloadToken((t) => t + 1)
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
      } else {
        setErrorMessage('Falha ao enviar os arquivos PDF.')
      }
    } finally {
      setIsUploading(false)
    }
  }

  async function handleOpenPdf(resumeId: string) {
    setOpeningPdfId(resumeId)
    setErrorMessage(null)
    try {
      const blob = await fetchResumePdfBlobApi(resumeId)
      const objectUrl = URL.createObjectURL(blob)
      window.open(objectUrl, '_blank', 'noopener,noreferrer')
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível visualizar o PDF.',
      )
    } finally {
      setOpeningPdfId(null)
    }
  }

  async function handleRetryResume(resumeId: string) {
    setRetryingId(resumeId)
    setErrorMessage(null)
    try {
      const updated = await retryResumeApi(resumeId)
      setPageData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          content: prev.content.map((item) =>
            item.id === resumeId ? { ...item, status: updated.status } : item,
          ),
        }
      })
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível reprocessar o currículo.',
      )
    } finally {
      setRetryingId(null)
    }
  }

  async function handleDeleteResume(resumeId: string) {
    setDeletingId(resumeId)
    setErrorMessage(null)
    try {
      await deleteResumeApi(resumeId)
      setConfirmDeleteId(null)
      const shouldGoBack =
        pageData && pageData.content.length === 1 && page > 0
      setIsLoading(true)
      if (shouldGoBack) {
        setPage((p) => p - 1)
      } else {
        setReloadToken((t) => t + 1)
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível excluir o currículo.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  function changePage(nextPage: number) {
    setIsLoading(true)
    setPage(nextPage)
  }

  const resumes = pageData?.content ?? []
  const totalElements = pageData?.totalElements ?? 0
  const totalPages = pageData?.totalPages ?? 0

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Enviar currículos (PDF)</CardTitle>
          <CardDescription>
            Selecione um ou mais currículos em PDF (máx. 15 MB por arquivo, 200
            MB por envio).
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 rounded-3xl border border-dashed bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <label
                htmlFor="resume-upload-input"
                className="block text-sm font-medium text-foreground"
              >
                Arquivos PDF
              </label>
              <input
                ref={fileInputRef}
                id="resume-upload-input"
                type="file"
                accept="application/pdf,.pdf"
                multiple
                onChange={handleFileSelection}
                className="block w-full text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-2xl file:border-0 file:bg-secondary file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-secondary-foreground hover:file:bg-secondary/80"
              />
            </div>

            <Button
              type="button"
              isDisabled={selectedFiles.length === 0 || isUploading}
              onPress={() => void handleUpload()}
            >
              {isUploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  <span>
                    Enviar{' '}
                    {selectedFiles.length > 0
                      ? `(${selectedFiles.length})`
                      : 'currículos'}
                  </span>
                </>
              )}
            </Button>
          </div>

          {selectedFiles.length > 0 && (
            <div className="space-y-1.5 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">
                Selecionados para envio:
              </p>
              <ul className="space-y-1">
                {selectedFiles.map((file, idx) => (
                  <li key={`${file.name}-${idx}`} className="flex gap-2">
                    <span className="truncate font-medium text-foreground">
                      {file.name}
                    </span>
                    <span>({formatBytes(file.size)})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {uploadResults && uploadResults.length > 0 && (
            <div className="space-y-2 rounded-3xl border bg-muted/20 p-4">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Resultado do envio
              </p>
              <ul className="space-y-2">
                {uploadResults.map((item, idx) => {
                  const accepted = item.resume !== null
                  const reasonText = item.rejectionReason
                    ? REJECT_REASON_LABELS[item.rejectionReason] ??
                      item.rejectionReason
                    : 'Arquivo rejeitado'

                  return (
                    <li
                      key={`${item.filename}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        {accepted ? (
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="size-4 shrink-0 text-destructive" />
                        )}
                        <span className="font-medium text-foreground">
                          {item.filename}
                        </span>
                      </div>

                      {accepted ? (
                        <Badge variant="default">Enviado para fila</Badge>
                      ) : (
                        <Badge variant="destructive">{reasonText}</Badge>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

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
          <CardTitle>Currículos da vaga</CardTitle>
          <CardDescription>
            {isLoading
              ? 'Carregando currículos...'
              : `${totalElements} ${totalElements === 1 ? 'currículo enviado' : 'currículos enviados'}`}
          </CardDescription>
          <CardAction>
            <Badge variant={sseConnected ? 'outline' : 'secondary'}>
              <Radio
                className={`size-3 ${sseConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}
              />
              <span>
                {sseConnected ? 'Tempo real ativo' : 'Conectando SSE...'}
              </span>
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              <span>Carregando lista de currículos...</span>
            </div>
          ) : resumes.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed py-10 text-center">
              <FileText className="size-8 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                Nenhum currículo enviado ainda
              </p>
              <p className="text-xs text-muted-foreground">
                Envie arquivos PDF acima para iniciar a avaliação automática por
                IA.
              </p>
            </div>
          ) : (
            <Table aria-label="Tabela de currículos enviados">
              <TableHeader>
                <TableHead isRowHeader>Arquivo</TableHead>
                <TableHead>Páginas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Enviado em</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableHeader>
              <TableBody>
                {resumes.map((resume) => {
                  const isConfirming = confirmDeleteId === resume.id
                  const isDeleting = deletingId === resume.id

                  return (
                    <TableRow key={resume.id} id={resume.id}>
                      <TableCell className="font-medium text-foreground whitespace-normal">
                        {resume.originalFilename}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {resume.pageCount}
                      </TableCell>
                      <TableCell>
                        <ResumeStatusBadge status={resume.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDateTime(resume.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              isDisabled={isDeleting}
                              onPress={() =>
                                void handleDeleteResume(resume.id)
                              }
                            >
                              {isDeleting ? 'Excluindo...' : 'Confirmar'}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              isDisabled={isDeleting}
                              onPress={() => setConfirmDeleteId(null)}
                            >
                              Cancelar
                            </Button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            {resume.status === 'FAILED' && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                isDisabled={retryingId === resume.id}
                                onPress={() =>
                                  void handleRetryResume(resume.id)
                                }
                              >
                                {retryingId === resume.id ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <RotateCcw className="size-3.5" />
                                )}
                                <span>Tentar novamente</span>
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant={
                                resume.status === 'COMPLETED'
                                  ? 'default'
                                  : 'outline'
                              }
                              size="sm"
                              onPress={() => {
                                if (onOpenAnalysis) {
                                  onOpenAnalysis(resume)
                                } else {
                                  navigate(
                                    `/jobs/${jobId}/resumes/${resume.id}/analysis`,
                                  )
                                }
                              }}
                            >
                              <Sparkles className="size-3.5" />
                              <span>Análise</span>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              isDisabled={openingPdfId === resume.id}
                              onPress={() => void handleOpenPdf(resume.id)}
                            >
                              <ExternalLink className="size-3.5" />
                              <span>PDF</span>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Excluir ${resume.originalFilename}`}
                              onPress={() => setConfirmDeleteId(resume.id)}
                            >
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {totalPages > 1 && (
          <CardFooter className="justify-between border-t">
            <span className="text-xs text-muted-foreground">
              Página {page + 1} de {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                isDisabled={page <= 0 || isLoading}
                onPress={() => changePage(Math.max(0, page - 1))}
              >
                <ChevronLeft className="size-4" />
                <span>Anterior</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                isDisabled={page + 1 >= totalPages || isLoading}
                onPress={() => changePage(page + 1)}
              >
                <span>Próxima</span>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>
    </div>
  )
}
