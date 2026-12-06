import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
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
import { deleteJobApi, listJobsApi } from '@/lib/jobs-api'
import type { JobSummaryResponse, PageResponse } from '@/types/api'

const PAGE_SIZE = 10

function formatDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(isoString))
  } catch {
    return isoString
  }
}

export function JobsListPage() {
  const navigate = useNavigate()

  const [pageData, setPageData] =
    useState<PageResponse<JobSummaryResponse> | null>(null)
  const [page, setPage] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function fetchJobs() {
      try {
        const response = await listJobsApi(page, PAGE_SIZE)
        if (!cancelled) {
          setPageData(response)
          setErrorMessage(null)
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Erro ao carregar as vagas.',
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void fetchJobs()

    return () => {
      cancelled = true
    }
  }, [page, reloadToken])

  function changePage(nextPage: number) {
    setIsLoading(true)
    setErrorMessage(null)
    setPage(nextPage)
  }

  async function handleDelete(jobId: string) {
    setDeletingId(jobId)
    setErrorMessage(null)
    try {
      await deleteJobApi(jobId)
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
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
      } else {
        setErrorMessage('Não foi possível excluir a vaga.')
      }
    } finally {
      setDeletingId(null)
    }
  }

  const jobs = pageData?.content ?? []
  const totalPages = pageData?.totalPages ?? 0
  const totalElements = pageData?.totalElements ?? 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Vagas de Emprego
          </h1>
          <p className="text-sm text-muted-foreground">
            Crie vagas, envie currículos em PDF e acompanhe a análise por IA.
          </p>
        </div>

        <Button type="button" onPress={() => navigate('/jobs/new')}>
          <Plus className="size-4" />
          <span>Nova vaga</span>
        </Button>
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
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Vagas cadastradas</CardTitle>
              <CardDescription>
                {isLoading
                  ? 'Carregando lista de vagas...'
                  : `${totalElements} ${totalElements === 1 ? 'vaga encontrada' : 'vagas encontradas'}`}
              </CardDescription>
            </div>
            {!isLoading && totalElements > 0 && (
              <Badge variant="secondary">
                Página {page + 1} de {Math.max(totalPages, 1)}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              <span>Buscando vagas...</span>
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Briefcase className="size-6" />
              </div>
              <div className="space-y-1">
                <p className="font-medium text-foreground">
                  Nenhuma vaga cadastrada
                </p>
                <p className="text-sm text-muted-foreground">
                  Comece criando sua primeira vaga com os requisitos desejados.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onPress={() => navigate('/jobs/new')}
              >
                <Plus className="size-4" />
                <span>Criar primeira vaga</span>
              </Button>
            </div>
          ) : (
            <Table aria-label="Tabela de vagas de emprego">
              <TableHeader>
                <TableRow>
                  <TableHead isRowHeader>Título</TableHead>
                  <TableHead>Criada em</TableHead>
                  <TableHead>Atualizada em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => {
                  const isConfirming = confirmDeleteId === job.id
                  const isDeleting = deletingId === job.id

                  return (
                    <TableRow key={job.id} id={job.id}>
                      <TableCell className="font-medium text-foreground whitespace-normal">
                        {job.title}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(job.createdAt)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(job.updatedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="mr-1 text-xs text-destructive">
                              Confirmar exclusão?
                            </span>
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              isDisabled={isDeleting}
                              onPress={() => void handleDelete(job.id)}
                            >
                              {isDeleting ? 'Excluindo...' : 'Sim, excluir'}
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
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onPress={() => navigate(`/jobs/${job.id}`)}
                            >
                              <Eye className="size-4" />
                              <span>Abrir</span>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Editar ${job.title}`}
                              onPress={() => navigate(`/jobs/${job.id}/edit`)}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Excluir ${job.title}`}
                              onPress={() => setConfirmDeleteId(job.id)}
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
              Mostrando {jobs.length} de {totalElements} registros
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
