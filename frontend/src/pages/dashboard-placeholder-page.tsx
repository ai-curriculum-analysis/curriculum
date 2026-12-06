import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function DashboardPlaceholderPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Vagas de Emprego</CardTitle>
        <CardDescription>
          Gerencie suas vagas e acompanhe a análise de currículos por IA.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Painel autenticado pronto.
        </p>
      </CardContent>
    </Card>
  )
}
