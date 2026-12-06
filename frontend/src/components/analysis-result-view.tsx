import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileWarning,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquare,
  Quote,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { ResumeStatusBadge } from '@/components/resume-status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type {
  RequirementResponse,
  RequirementStatus,
  ResumeAnalysisResponse,
} from '@/types/api'

interface RequirementStatusStyle {
  label: string
  variant: 'default' | 'secondary' | 'destructive' | 'outline'
}

const REQUIREMENT_STATUS_MAP: Record<
  RequirementStatus,
  RequirementStatusStyle
> = {
  IDENTIFIED: {
    label: 'Identificado',
    variant: 'default',
  },
  PARTIALLY_IDENTIFIED: {
    label: 'Parcialmente identificado',
    variant: 'secondary',
  },
  NOT_IDENTIFIED: {
    label: 'Não identificado',
    variant: 'destructive',
  },
  INCONCLUSIVE: {
    label: 'Inconclusivo',
    variant: 'outline',
  },
}

function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  const meta = REQUIREMENT_STATUS_MAP[status]

  return (
    <Badge variant={meta.variant}>
      {status === 'IDENTIFIED' && <CheckCircle2 className="size-3" />}
      {status === 'PARTIALLY_IDENTIFIED' && (
        <AlertTriangle className="size-3" />
      )}
      {status === 'NOT_IDENTIFIED' && <XCircle className="size-3" />}
      {status === 'INCONCLUSIVE' && <HelpCircle className="size-3" />}
      <span>{meta.label}</span>
    </Badge>
  )
}

function formatAnalysedAt(iso: string | null): string | null {
  if (!iso) return null
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export interface AnalysisResultViewProps {
  analysis: ResumeAnalysisResponse
  jobRequirements?: RequirementResponse[]
  onRetry?: () => void
  isRetrying?: boolean
}

export function AnalysisResultView({
  analysis,
  jobRequirements,
  onRetry,
  isRetrying = false,
}: AnalysisResultViewProps) {
  const { status, modelUsed, analysedAt, result } = analysis
  const formattedDate = formatAnalysedAt(analysedAt)

  const mandatoryById = new Map<string, boolean>()
  if (jobRequirements) {
    for (const req of jobRequirements) {
      mandatoryById.set(req.id, req.mandatory)
    }
  }

  if (!result) {
    return (
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Status da análise</CardTitle>
            <ResumeStatusBadge status={status} />
          </div>
          <CardDescription>
            {status === 'QUEUED' &&
              'O currículo aguarda na fila para ser processado pelo worker de IA.'}
            {status === 'PROCESSING' &&
              'A IA está avaliando o currículo neste momento. Os resultados aparecerão automaticamente.'}
            {status === 'FAILED' &&
              'Ocorreu uma falha durante a avaliação deste currículo pelo provedor de IA.'}
            {status === 'NO_TEXT' &&
              'Não foi possível extrair texto legível deste PDF (ex.: documento apenas escaneado como imagem).'}
            {status === 'COMPLETED' &&
              'Nenhum resultado detalhado retornado para este currículo.'}
          </CardDescription>
        </CardHeader>

        {(status === 'QUEUED' || status === 'PROCESSING') && (
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              <span>Aguardando conclusão do processamento...</span>
            </div>
          </CardContent>
        )}

        {(status === 'FAILED' || status === 'NO_TEXT') && (
          <CardContent>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <div className="flex items-center gap-2">
                <FileWarning className="size-4 shrink-0" />
                <span>
                  {status === 'NO_TEXT'
                    ? 'Envie um PDF com camada de texto selecionável para permitir a análise automática.'
                    : 'Você pode solicitar uma nova tentativa de análise sem precisar reenviar o PDF.'}
                </span>
              </div>
              {status === 'FAILED' && onRetry && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isDisabled={isRetrying}
                  onPress={onRetry}
                >
                  {isRetrying ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="size-3.5" />
                  )}
                  <span>
                    {isRetrying ? 'Reenviando para fila...' : 'Tentar novamente'}
                  </span>
                </Button>
              )}
            </div>
          </CardContent>
        )}
      </Card>
    )
  }

  const counts = {
    IDENTIFIED: result.requirements.filter((r) => r.status === 'IDENTIFIED')
      .length,
    PARTIALLY_IDENTIFIED: result.requirements.filter(
      (r) => r.status === 'PARTIALLY_IDENTIFIED',
    ).length,
    NOT_IDENTIFIED: result.requirements.filter(
      (r) => r.status === 'NOT_IDENTIFIED',
    ).length,
    INCONCLUSIVE: result.requirements.filter((r) => r.status === 'INCONCLUSIVE')
      .length,
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="size-5 text-primary" />
                <span>Resumo da Avaliação por IA</span>
              </CardTitle>
              <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {formattedDate && <span>Analisado em {formattedDate}</span>}
                {modelUsed && (
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="size-3.5" />
                    <span>Modelo: {modelUsed}</span>
                  </span>
                )}
              </CardDescription>
            </div>
            <ResumeStatusBadge status={status} />
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-3xl border bg-muted/20 p-3.5">
              <p className="text-xs text-muted-foreground">Identificados</p>
              <p className="mt-1 font-heading text-2xl font-semibold text-foreground">
                {counts.IDENTIFIED}
              </p>
            </div>
            <div className="rounded-3xl border bg-muted/20 p-3.5">
              <p className="text-xs text-muted-foreground">Parciais</p>
              <p className="mt-1 font-heading text-2xl font-semibold text-foreground">
                {counts.PARTIALLY_IDENTIFIED}
              </p>
            </div>
            <div className="rounded-3xl border bg-muted/20 p-3.5">
              <p className="text-xs text-muted-foreground">Não identificados</p>
              <p className="mt-1 font-heading text-2xl font-semibold text-foreground">
                {counts.NOT_IDENTIFIED}
              </p>
            </div>
            <div className="rounded-3xl border bg-muted/20 p-3.5">
              <p className="text-xs text-muted-foreground">Inconclusivos</p>
              <p className="mt-1 font-heading text-2xl font-semibold text-foreground">
                {counts.INCONCLUSIVE}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {result.documentAlerts.length > 0 && (
        <Card className="ring-destructive/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="size-5" />
              <span>Alertas do Documento ({result.documentAlerts.length})</span>
            </CardTitle>
            <CardDescription>
              Observações de atenção detectadas pela IA na estrutura ou conteúdo
              do documento.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.documentAlerts.map((alert, idx) => (
                <li
                  key={idx}
                  className="rounded-2xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
                >
                  {alert}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            Requisitos avaliados ({result.requirements.length})
          </CardTitle>
          <CardDescription>
            Análise individualizada de aderência, evidências encontradas no
            texto e justificativa técnica.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {result.requirements.map((item) => {
            const isMandatory = mandatoryById.get(item.requirementId)

            return (
              <div
                key={item.requirementId}
                className="space-y-3 rounded-3xl border bg-muted/15 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">
                      {item.requirement}
                    </p>
                    {isMandatory !== undefined && (
                      <Badge
                        variant={isMandatory ? 'outline' : 'ghost'}
                        className="text-[11px]"
                      >
                        {isMandatory
                          ? 'Critério obrigatório'
                          : 'Critério desejável'}
                      </Badge>
                    )}
                  </div>
                  <RequirementStatusBadge status={item.status} />
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.justification}
                </p>

                {item.evidence && (
                  <div className="flex items-start gap-2.5 rounded-2xl border bg-background px-3.5 py-2.5 text-xs text-muted-foreground">
                    <Quote className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <div>
                      <span className="font-medium text-foreground">
                        Evidência no currículo:{' '}
                      </span>
                      <span className="italic">"{item.evidence}"</span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="size-4 text-primary" />
              <span>Destaques ({result.highlights.length})</span>
            </CardTitle>
            <CardDescription>
              Pontos fortes e diferenciais observados no perfil.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {result.highlights.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum destaque adicional registrado.
              </p>
            ) : (
              <ul className="space-y-2 text-sm text-foreground">
                {result.highlights.map((highlight, idx) => (
                  <li
                    key={idx}
                    className="rounded-2xl bg-muted/30 px-3.5 py-2.5"
                  >
                    {highlight}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="size-4 text-primary" />
              <span>Pontos a esclarecer ({result.clarifications.length})</span>
            </CardTitle>
            <CardDescription>
              Lacunas ou informações ambíguas que merecem validação.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {result.clarifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum ponto pendente de esclarecimento.
              </p>
            ) : (
              <ul className="space-y-2 text-sm text-foreground">
                {result.clarifications.map((clarification, idx) => (
                  <li
                    key={idx}
                    className="rounded-2xl bg-muted/30 px-3.5 py-2.5"
                  >
                    {clarification}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="size-4 text-primary" />
            <span>
              Perguntas sugeridas para entrevista (
              {result.interviewQuestions.length})
            </span>
          </CardTitle>
          <CardDescription>
            Roteiro gerado pela IA para aprofundar a avaliação técnica na
            entrevista.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {result.interviewQuestions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma pergunta sugerida para este currículo.
            </p>
          ) : (
            <ol className="list-decimal space-y-2 pl-5 text-sm text-foreground">
              {result.interviewQuestions.map((question, idx) => (
                <li key={idx} className="pl-1 leading-relaxed">
                  {question}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
