import { ApiError, apiRequest, fetchWithAuth } from '@/lib/api-client'
import type {
  ErrorResponse,
  PageResponse,
  ResumeAnalysisResponse,
  ResumeSummaryResponse,
  UploadRejectReason,
  UploadResumesResponse,
} from '@/types/api'

export const UPLOAD_MAX_FILE_BYTES = 15 * 1024 * 1024
export const UPLOAD_MAX_REQUEST_BYTES = 200 * 1024 * 1024

export const REJECT_REASON_LABELS: Record<UploadRejectReason, string> = {
  EMPTY_FILE: 'Arquivo vazio',
  EMPTY_PDF: 'PDF sem conteúdo ou páginas',
  FILE_TOO_LARGE: 'Arquivo excede o limite de 15 MB',
  NOT_A_PDF: 'O arquivo enviado não é um PDF válido',
  ENCRYPTED: 'PDF protegido por senha ou criptografado',
  CORRUPT_PDF: 'Arquivo PDF corrompido ou ilegível',
  TOO_MANY_PAGES: 'PDF excede o limite máximo de páginas',
}

export async function uploadResumesApi(
  jobId: string,
  files: File[],
): Promise<UploadResumesResponse> {
  const formData = new FormData()
  for (const file of files) {
    formData.append('files', file)
  }

  const response = await fetchWithAuth(`/api/jobs/${jobId}/resumes`, {
    method: 'POST',
    body: formData,
  })

  if (response.status === 201 || response.status === 422) {
    return (await response.json()) as UploadResumesResponse
  }

  let message = 'Falha ao enviar currículos.'
  let errors: Record<string, string> = {}
  try {
    const text = await response.text()
    if (text) {
      const parsed = JSON.parse(text) as Partial<ErrorResponse>
      message = parsed.message || message
      errors = parsed.errors ?? {}
    }
  } catch {
    // Ignore non-JSON error body
  }

  throw new ApiError(response.status, message, errors)
}

export async function listResumesApi(
  jobId: string,
  page = 0,
  size = 20,
): Promise<PageResponse<ResumeSummaryResponse>> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  })
  return apiRequest<PageResponse<ResumeSummaryResponse>>(
    `/api/jobs/${jobId}/resumes?${params.toString()}`,
  )
}

export async function fetchResumePdfBlobApi(resumeId: string): Promise<Blob> {
  const response = await fetchWithAuth(`/api/resumes/${resumeId}/pdf`)
  if (!response.ok) {
    throw new ApiError(response.status, 'Não foi possível abrir o PDF.')
  }
  return response.blob()
}

export async function deleteResumeApi(resumeId: string): Promise<void> {
  return apiRequest<void>(`/api/resumes/${resumeId}`, {
    method: 'DELETE',
  })
}

export async function getResumeAnalysisApi(
  resumeId: string,
): Promise<ResumeAnalysisResponse> {
  return apiRequest<ResumeAnalysisResponse>(`/api/resumes/${resumeId}/analysis`)
}

export async function retryResumeApi(
  resumeId: string,
): Promise<ResumeSummaryResponse> {
  return apiRequest<ResumeSummaryResponse>(`/api/resumes/${resumeId}/retry`, {
    method: 'POST',
  })
}
