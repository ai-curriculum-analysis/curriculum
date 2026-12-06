import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, FileText, Loader2 } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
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
import { useAuth } from '@/hooks/use-auth'
import { ApiError } from '@/lib/api-client'

const PASSWORD_PATTERN = /(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\d)(?=.*[^\p{L}\d\s]).*/u

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validateLocally(): Record<string, string> {
    const errors: Record<string, string> = {}
    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 3 || trimmedName.length > 32) {
      errors.name = 'O nome deve ter entre 3 e 32 caracteres.'
    }
    if (!trimmedEmail || trimmedEmail.length > 254) {
      errors.email = 'Informe um e-mail válido com até 254 caracteres.'
    }
    if (password.length < 8 || password.length > 32) {
      errors.password = 'A senha deve ter entre 8 e 32 caracteres.'
    } else if (!PASSWORD_PATTERN.test(password)) {
      errors.password =
        'A senha deve conter letra maiúscula, minúscula, número e caractere especial.'
    }

    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)

    const clientErrors = validateLocally()
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      })
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
        setFieldErrors(err.errors)
      } else {
        setErrorMessage('Não foi possível concluir o cadastro.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
          <FileText className="size-5" />
        </div>
        <span className="font-heading text-xl font-semibold tracking-tight">
          Curriculum AI
        </span>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Criar conta</CardTitle>
          <CardDescription>
            Cadastre-se para gerenciar vagas e analisar currículos com IA.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
                htmlFor="register-name"
                className="block text-sm font-medium text-foreground"
              >
                Nome
              </label>
              <Input
                id="register-name"
                name="name"
                type="text"
                placeholder="Seu nome completo"
                autoComplete="name"
                required
                minLength={3}
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
              />
              {fieldErrors.name && (
                <p className="text-xs text-destructive">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="register-email"
                className="block text-sm font-medium text-foreground"
              >
                E-mail
              </label>
              <Input
                id="register-email"
                name="email"
                type="email"
                placeholder="voce@empresa.com"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email && (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="register-password"
                className="block text-sm font-medium text-foreground"
              >
                Senha
              </label>
              <Input
                id="register-password"
                name="password"
                type="password"
                placeholder="Mínimo de 8 caracteres"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={32}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              {fieldErrors.password ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.password}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  8 a 32 caracteres com maiúscula, minúscula, número e símbolo.
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              isDisabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Cadastrando...</span>
                </>
              ) : (
                <span>Criar conta</span>
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t text-sm text-muted-foreground">
          <span>Já possui conta?&nbsp;</span>
          <Link
            to="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Entrar
          </Link>
        </CardFooter>
      </Card>
    </div>
  )
}
