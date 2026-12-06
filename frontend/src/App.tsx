import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/app-layout'
import { ProtectedRoute } from '@/components/protected-route'
import { PublicLayout } from '@/components/public-layout'
import { PublicOnlyRoute } from '@/components/public-only-route'
import { AuthProvider } from '@/contexts/auth-context'
import { JobCreatePage } from '@/pages/job-create-page'
import { JobDetailPage } from '@/pages/job-detail-page'
import { JobEditPage } from '@/pages/job-edit-page'
import { JobsListPage } from '@/pages/jobs-list-page'
import { LoginPage } from '@/pages/login-page'
import { RegisterPage } from '@/pages/register-page'
import { ResumeAnalysisPage } from '@/pages/resume-analysis-page'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route element={<PublicLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<JobsListPage />} />
          <Route path="/jobs/new" element={<JobCreatePage />} />
          <Route path="/jobs/:jobId" element={<JobDetailPage />} />
          <Route path="/jobs/:jobId/edit" element={<JobEditPage />} />
          <Route
            path="/jobs/:jobId/resumes/:resumeId/analysis"
            element={<ResumeAnalysisPage />}
          />
          <Route
            path="/resumes/:resumeId/analysis"
            element={<ResumeAnalysisPage />}
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
