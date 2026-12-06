import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileWarning,
  Loader2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { ResumeStatus } from '@/types/api'

interface StatusMeta {
  label: string
  variant: 'default' | 'secondary' | 'destructive' | 'outline'
}

const STATUS_CONFIG: Record<ResumeStatus, StatusMeta> = {
  QUEUED: {
    label: 'Na fila',
    variant: 'secondary',
  },
  PROCESSING: {
    label: 'Processando',
    variant: 'outline',
  },
  COMPLETED: {
    label: 'Concluído',
    variant: 'default',
  },
  FAILED: {
    label: 'Falhou',
    variant: 'destructive',
  },
  NO_TEXT: {
    label: 'Sem texto extraível',
    variant: 'destructive',
  },
}

export function ResumeStatusBadge({ status }: { status: ResumeStatus }) {
  const config = STATUS_CONFIG[status]

  return (
    <Badge variant={config.variant}>
      {status === 'QUEUED' && <Clock className="size-3" />}
      {status === 'PROCESSING' && <Loader2 className="size-3 animate-spin" />}
      {status === 'COMPLETED' && <CheckCircle2 className="size-3" />}
      {status === 'FAILED' && <AlertTriangle className="size-3" />}
      {status === 'NO_TEXT' && <FileWarning className="size-3" />}
      <span>{config.label}</span>
    </Badge>
  )
}
