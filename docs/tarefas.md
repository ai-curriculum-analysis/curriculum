# Tarefas do frontend

Lista de tarefas com objetivo de "concluído" (Done when) e status atual.

| # | Tarefa | Done when | Status |
|---|--------|-----------|--------|
| 1 | Corrigir CORS no backend | `SecurityConfig.kt` aceita `http://localhost:5173`; backend compila (`./gradlew`) | Edit feito (origin 5173 adicionado); **compile bloqueado** — sem JDK na máquina (Gradle 9.9.2 não roda sem Java). Edit em si é uma linha,低风险. |
| 2 | Base do frontend | Deps instaladas (shadcn/ui, react-router-dom, lucide-react, Vitest+jsdom, Tailwind v4); `npm run build` ✓; `npm run lint` ✓ (0 errors); dev server em `http://localhost:5173` | **Done** |
| 3 | Documentação em md | Arquivos md no projeto documentando tarefas, stack e contrato do backend | **Em progresso** (este arquivo + `stack.md` + `backend-contract.md`) |
| 4 | Autenticação | Páginas de login/cadastro funcionam; token em localStorage com refresh automático em 401; rotas protegidas redirecionam para login | Pendente |
| 5 | CRUD de vagas | Listar (paginado), criar (form com requisitos `mandatory`), editar (PUT), deletar (204) com componentes shadcn/ui | Pendente |
| 6 | Upload de currículos + status em tempo real | Upload multipart POST funciona (201/422 com `rejectionReason`); status atualiza ao vivo via SSE | Pendente — **nota técnica:** endpoint SSE exige JWT Bearer, mas `EventSource` não pode enviar header `Authorization` → usar `fetch` + `ReadableStream` com parsing manual do event-stream (documentado em `backend-contract.md`). |
| 7 | Exibição da análise de IA | `GET /api/resumes/{id}/analysis` renderiza o resultado (`requirements[]` com status, `highlights[]`, `clarifications[]`, `interviewQuestions[]`, `documentAlerts[]`) | Pendente |
| 8 | Testes unitários (Vitest) | Testes de componentes passam (`npm run test`) | Pendente |
| 9 | Verificação final + commits | `build` + `lint` + `test` todos passam; commits por tarefa (mensagens aprovadas pelo usuário) | Pendente |

## Commits proposed (aprovados pelo usuário)

| # | Mensagem |
|---|---------|
| 1 | `fix: permitir CORS do frontend na porta 5173` |
| 2 | `feat: adicionar dependências e configurar base do frontend (shadcn/ui, Vitest, react-router)` |
| 3 | `docs: documentar tarefas, stack e contrato do backend` |
| 4 | `feat: implementar autenticação com login, cadastro e refresh automático` |
| 5 | `feat: implementar CRUD de vagas de emprego` |
| 6 | `feat: implementar upload de currículos e status em tempo real via SSE` |
| 7 | `feat: exibir análise de currículos por IA` |
| 8 | `test: adicionar testes unitários dos componentes com Vitest` |