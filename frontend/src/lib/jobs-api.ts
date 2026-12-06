import { apiRequest } from '@/lib/api-client'
import type {
  JobDetailResponse,
  JobRequest,
  JobSummaryResponse,
  PageResponse,
} from '@/types/api'

export async function listJobsApi(
  page = 0,
  size = 20,
): Promise<PageResponse<JobSummaryResponse>> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  })
  return apiRequest<PageResponse<JobSummaryResponse>>(`/api/jobs?${params.toString()}`)
}

export async function getJobApi(jobId: string): Promise<JobDetailResponse> {
  return apiRequest<JobDetailResponse>(`/api/jobs/${jobId}`)
}

export async function createJobApi(payload: JobRequest): Promise<JobDetailResponse> {
  return apiRequest<JobDetailResponse>('/api/jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateJobApi(
  jobId: string,
  payload: JobRequest,
): Promise<JobDetailResponse> {
  return apiRequest<JobDetailResponse>(`/api/jobs/${jobId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteJobApi(jobId: string): Promise<void> {
  return apiRequest<void>(`/api/jobs/${jobId}`, {
    method: 'DELETE',
  })
}
