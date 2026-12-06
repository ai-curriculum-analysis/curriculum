export interface TokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  name: string
  password: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface MeResponse {
  id: string
  name: string
  email: string
}

export interface ErrorResponse {
  status: number
  message: string
  errors?: Record<string, string>
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface RequirementDraft {
  description: string
  mandatory: boolean
}

export interface JobRequest {
  title: string
  description: string
  requirements: RequirementDraft[]
}

export interface RequirementResponse {
  id: string
  description: string
  mandatory: boolean
  position: number
}

export interface JobSummaryResponse {
  id: string
  title: string
  createdAt: string
  updatedAt: string
}

export interface JobDetailResponse {
  id: string
  title: string
  description: string
  requirements: RequirementResponse[]
  createdAt: string
  updatedAt: string
}

export type ResumeStatus =
  | 'QUEUED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'NO_TEXT'

export interface ResumeSummaryResponse {
  id: string
  originalFilename: string
  status: ResumeStatus
  pageCount: number
  createdAt: string
}

export type UploadRejectReason =
  | 'EMPTY_FILE'
  | 'EMPTY_PDF'
  | 'FILE_TOO_LARGE'
  | 'NOT_A_PDF'
  | 'ENCRYPTED'
  | 'CORRUPT_PDF'
  | 'TOO_MANY_PAGES'

export interface UploadResumeResultResponse {
  filename: string
  resume: ResumeSummaryResponse | null
  rejectionReason: UploadRejectReason | null
}

export interface UploadResumesResponse {
  results: UploadResumeResultResponse[]
}

export interface ResumeStatusEvent {
  jobId: string
  resumeId: string
  status: ResumeStatus
  updatedAt: string
}

export type RequirementStatus =
  | 'IDENTIFIED'
  | 'PARTIALLY_IDENTIFIED'
  | 'NOT_IDENTIFIED'
  | 'INCONCLUSIVE'

export interface RequirementAnalysis {
  requirementId: string
  requirement: string
  status: RequirementStatus
  evidence: string | null
  justification: string
}

export interface AnalysisResult {
  requirements: RequirementAnalysis[]
  highlights: string[]
  clarifications: string[]
  interviewQuestions: string[]
  documentAlerts: string[]
}

export interface ResumeAnalysisResponse {
  resumeId: string
  status: ResumeStatus
  modelUsed: string | null
  analysedAt: string | null
  result: AnalysisResult | null
}
