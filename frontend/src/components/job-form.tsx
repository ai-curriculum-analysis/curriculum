import { useState, type FormEvent } from 'react'
import { AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react'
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
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/lib/api-client'
import type { JobRequest, RequirementDraft } from '@/types/api'

interface RequirementFormItem extends RequirementDraft {
  key: string
}

export interface JobFormProps {
  initialValues?: JobRequest
  submitLabel: string
  heading: string
  subheading: string
  onSubmit: (payload: JobRequest) => Promise<void>
  onCancel: () => void
}

let nextReqCounter = 1
function createRequirementKey() {
  nextReqCounter += 1
  return `req-${nextReqCounter}`
}

export function JobForm({
  initialValues,
  submitLabel,
  heading,
  subheading,
  onSubmit,
  onCancel,
}: JobFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '')
  const [description, setDescription] = useState(
    initialValues?.description ?? '',
  )
  const [requirements, setRequirements] = useState<RequirementFormItem[]>(() => {
    if (initialValues?.requirements && initialValues.requirements.length > 0) {
      return initialValues.requirements.map((req) => ({
        key: createRequirementKey(),
        description: req.description,
        mandatory: req.mandatory,
      }))
    }
    return [
      {
        key: createRequirementKey(),
        description: '',
        mandatory: true,
      },
    ]
  })

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleAddRequirement() {
    if (requirements.length >= 15) return
    setRequirements((prev) => [
      ...prev,
      {
        key: createRequirementKey(),
        description: '',
        mandatory: true,
      },
    ])
  }

  function handleRemoveRequirement(key: string) {
    if (requirements.length <= 1) return
    setRequirements((prev) => prev.filter((item) => item.key !== key))
  }

  function handleRequirementDescriptionChange(key: string, value: string) {
    setRequirements((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, description: value } : item,
      ),
    )
  }

  function handleToggleMandatory(key: string) {
    setRequirements((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, mandatory: !item.mandatory } : item,
      ),
    )
  }

  function validateLocally(): Record<string, string> {
    const errors: Record<string, string> = {}
    const trimmedTitle = title.trim()
    const trimmedDesc = description.trim()

    if (!trimmedTitle) {
      errors.title = 'O título da vaga é obrigatório.'
    } else if (trimmedTitle.length > 300) {
      errors.title = 'O título deve ter no máximo 300 caracteres.'
    }

    if (!trimmedDesc) {
      errors.description = 'A descrição da vaga é obrigatória.'
    }

    if (requirements.length < 1 || requirements.length > 15) {
      errors.requirements = 'Informe entre 1 e 15 requisitos.'
    }

    requirements.forEach((req, idx) => {
      const text = req.description.trim()
      if (!text) {
        errors[`requirements[${idx}].description`] =
          'A descrição do requisito é obrigatória.'
      } else if (text.length > 300) {
        errors[`requirements[${idx}].description`] =
          'O requisito deve ter no máximo 300 caracteres.'
      }
    })

    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)

    const localErrors = validateLocally()
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        requirements: requirements.map((req) => ({
          description: req.description.trim(),
          mandatory: req.mandatory,
        })),
      })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
        setFieldErrors(err.errors)
      } else {
        setErrorMessage('Não foi possível salvar a vaga.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{heading}</CardTitle>
        <CardDescription>{subheading}</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="job-title"
              className="block text-sm font-medium text-foreground"
            >
              Título da vaga
            </label>
            <Input
              id="job-title"
              name="title"
              type="text"
              placeholder="Ex.: Pessoa Desenvolvedora Backend Kotlin Pleno"
              maxLength={300}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title && (
              <p className="text-xs text-destructive">{fieldErrors.title}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="job-description"
              className="block text-sm font-medium text-foreground"
            >
              Descrição
            </label>
            <Textarea
              id="job-description"
              name="description"
              rows={5}
              placeholder="Descreva responsabilidades, contexto da equipe e desafios técnicos..."
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
            />
            {fieldErrors.description && (
              <p className="text-xs text-destructive">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="block text-sm font-medium text-foreground">
                  Requisitos ({requirements.length}/15)
                </span>
                <span className="text-xs text-muted-foreground">
                  Defina entre 1 e 15 critérios e marque se são obrigatórios ou
                  desejáveis.
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onPress={handleAddRequirement}
                isDisabled={requirements.length >= 15}
              >
                <Plus className="size-4" />
                <span>Adicionar requisito</span>
              </Button>
            </div>

            {fieldErrors.requirements && (
              <p className="text-xs text-destructive">
                {fieldErrors.requirements}
              </p>
            )}

            <div className="space-y-3">
              {requirements.map((req, index) => {
                const itemError =
                  fieldErrors[`requirements[${index}].description`]
                return (
                  <div
                    key={req.key}
                    className="rounded-3xl border bg-muted/20 p-3.5"
                  >
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <span className="text-xs font-medium text-muted-foreground sm:w-7">
                        #{index + 1}
                      </span>

                      <div className="flex-1">
                        <Input
                          aria-label={`Requisito ${index + 1}`}
                          placeholder="Ex.: Experiência com Spring Boot e APIs REST"
                          maxLength={300}
                          value={req.description}
                          onChange={(e) =>
                            handleRequirementDescriptionChange(
                              req.key,
                              e.target.value,
                            )
                          }
                          aria-invalid={Boolean(itemError)}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 sm:justify-end">
                        <label className="flex cursor-pointer items-center gap-2 text-xs select-none">
                          <input
                            type="checkbox"
                            checked={req.mandatory}
                            onChange={() => handleToggleMandatory(req.key)}
                            className="size-4 rounded accent-primary"
                          />
                          <Badge
                            variant={req.mandatory ? 'default' : 'secondary'}
                          >
                            {req.mandatory ? 'Obrigatório' : 'Desejável'}
                          </Badge>
                        </label>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remover requisito ${index + 1}`}
                          onPress={() => handleRemoveRequirement(req.key)}
                          isDisabled={requirements.length <= 1}
                        >
                          <Trash2 className="size-4 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>

                    {itemError && (
                      <p className="mt-1.5 text-xs text-destructive sm:pl-7">
                        {itemError}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>

        <CardFooter className="mt-6 justify-end gap-2 border-t">
          <Button
            type="button"
            variant="outline"
            onPress={onCancel}
            isDisabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button type="submit" isDisabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Salvando...</span>
              </>
            ) : (
              <span>{submitLabel}</span>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
