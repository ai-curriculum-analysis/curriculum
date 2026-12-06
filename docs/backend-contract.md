# Contrato do backend (curriculum)

Backend Kotlin/Spring Boot em `curriculum/`. Porta default **8080** (sem `server.port` no `application.yaml`). PostgreSQL via `docker-compose.yml` (porta **5433**, DB `curriculum`, user `curriculum`).

## CORS

`SecurityConfig.kt` `corsConfigurationSource`: allowedOrigins `http://localhost:80`, `http://localhost`, **`http://localhost:5173`** (edit feito na task 1); methods GET/POST/PUT/PATCH/DELETE/OPTIONS; headers Authorization, Content-Type; maxAge 2600.

## Auth (público, `/api/auth`)

- `POST /api/auth/register` — body `{email, name, password}` → `TokenResponse {accessToken, refreshToken, tokenType:"Bearer"}` (201).
- `POST /api/auth/login` — body `{email, password}` → `TokenResponse` (200).
- `POST /api/auth/refresh` — body `{refreshToken}` → `TokenResponse` (200).

`RegisterRequest` validação: email ≤254 + `@Email` + `NoNullChars`; name 3–32 + `NoNullChars`; password 8–32 + pattern (uppercase, lowercase, digits, special chars) + `NoNullChars`.

## Jobs (JWT Bearer, `/api/jobs`)

- `POST /api/jobs` — body `JobRequest {title ≤300, description, requirements[{description ≤300, mandatory default true}] size 1–15}` → `JobDetailResponse {id, title, description, requirements[], createdAt, updatedAt}` (201, location `/api/jobs/{id}`).
- `GET /api/jobs` (`page` default 0, `size` default 20) → `PageResponse<JobSummaryResponse> {content, page, size, totalElements, totalPages}` (200).
- `GET /api/jobs/{jobId}` → `JobDetailResponse` (200).
- `PUT /api/jobs/{jobId}` — body `JobRequest` → `JobDetailResponse` (200).
- `DELETE /api/jobs/{jobId}` → 204.

`RequirementResponse {id, description, mandatory, position}`.

## Resumes (JWT Bearer, `/api`)

- `POST /api/jobs/{jobId}/resumes` — multipart, param `files` → `UploadResumesResponse {results[{filename, resume?, rejectionReason?}]}` (201 success / 422 rejected). `UploadRejectReason` enum: `EMPTY_FILE`, `EMPTY_PDF`, `FILE_TOO_LARGE`, `NOT_A_PDF`, `ENCRYPTED`, `CORRUPT_PDF`, `TOO_MANY_PAGES`. Multipart limits: `max-file-size` 15MB, `max-request-size` 200MB.
- `GET /api/jobs/{jobId}/resumes` (`page`/`size`) → `PageResponse<ResumeSummaryResponse> {id, originalFilename, status, pageCount, createdAt}` (200).
- `GET /api/resumes/{resumeId}/pdf` → bytes `application/pdf` inline (200, `CacheControl noStore`, `ContentDisposition inline` filename UTF_8).
- `GET /api/jobs/{jobId}/resumes/events` — SSE `text/event-stream` → eventos named **`connected`** (data `"ok") e **`event-status`** (data `ResumeStatusEvent {jobId, resumeId, status, updatedAt}`). Emitter timeout 5min. **Nota técnica:** endpoint exige JWT Bearer, mas `EventSource` não pode enviar header `Authorization` → usar `fetch` + `ReadableStream` com parsing manual do event-stream (lines `event: ...` / `data: ...`).
- `GET /api/resumes/{resumeId}/analysis` → `ResumeAnalysisResponse {resumeId, status, modelUsed?, analysedAt?, result?}` (200). `AnalysisResult {requirements[{requirementId, requirement, status, evidence?, justification}], highlights[], clarifications[], interviewQuestions[], documentAlerts[]}`. `RequirementStatus` enum: `IDENTIFIED`, `PARTIALLY_IDENTIFIED`, `NOT_IDENTIFIED`, `INCONCLUSIVE`.
- `DELETE /api/resumes/{resumeId}` → 204.

## User

- `GET /api/users/me` → `MeResponse {id, name, email}` (200).

## Status enum (ResumeStatus)

`QUEUED`, `PROCESSING`, **`COMPLETED`**, `FAILED`, `NO_TEXT` — **é `COMPLETED`, não "COMPLETE/FINISHED"** como o usuário recordou.

## Worker

`AnalysisWorker` `@Scheduled(fixedDelay = 5_000)` `poll()` → `analysisService.processNextQueued()` puxa resumes em `QUEUED`.

## Pagination

`application.yaml` `spring.data.web.pageable`: `max-page-size` 100, `default-page-size` 20.

## AI / Groq

`application.yaml` `groq`: `base-url` `https://api.groq.com/openai/v1`, `api-key` env `GROQ_API_KEY`, `model` env `GROQ_MODEL` default `openai/gpt-oss-120b`, `timeout` 30s.

## JWT / Password

`jwt`: `secret` env `JWT_SECRET`, `access-ttl` 15m. Password encoder: `Argon2PasswordEncoder` (16 salt bytes, 32 hash, 1 paralelism, 64KiB memory, 3 iterations).

## Error handling (`ApiExceptionHandler`)

`ErrorResponse {status, message, errors map}` ( NON_EMPTY include). Handlers:
- 400 `MethodArgumentNotValidException` (validation, `errors` grouped by field).
- 400 `HttpMessageNotReadableException` / multipart/param/type mismatch → "Invalid Request".
- 404 `NoResourceFoundException` → "Route not found".
- 405 `HttpRequestMethodNotSupportedException`.
- 409 `DataIntegrityViolationException`.
- 413 `MaxUploadSizeExceededException` → "Upload too large".
- 415 `HttpMediaTypeNotSupportedException`.
- 500 unexpected `Exception`.
- `ResponseStatusException` → status/reason passthrough.