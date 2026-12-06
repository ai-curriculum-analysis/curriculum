import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { JobForm } from '@/components/job-form'
import { createJobApi } from '@/lib/jobs-api'
import type { JobRequest } from '@/types/api'

export function JobCreatePage() {
  const navigate = useNavigate()

  async function handleSubmit(payload: JobRequest) {
    const created = await createJobApi(payload)
    navigate(`/jobs/${created.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        <span>Voltar para vagas</span>
      </Link>

      <JobForm
        heading="Nova vaga"
        subheading="Preencha os detalhes da posição e os requisitos que a IA utilizará para avaliar os currículos."
        submitLabel="Criar vaga"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/')}
      />
    </div>
  )
}
