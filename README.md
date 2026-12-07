# Contrata AI — Assistente Inteligente para Análise de Currículos

> Trabalho de Conclusão / Entrega Final da disciplina de **Inteligência Artificial**  
> **Instituto Federal de Educação, Ciência e Tecnologia de São Paulo (IFSP) — Campus Pirituba**  
> Curso: Tecnologia em Análise e Desenvolvimento de Sistemas (ADS)

**Integrantes do Grupo:**
- Carlos Eduardo Custódio
- Rafael Santos
- Ryan Müller
- Victor Botelho
- William Kermer

---

## 1. Visão Geral e Propósito

O **Contrata AI** é uma aplicação web de apoio à triagem inicial de currículos em PDF para recrutadores e lideranças técnicas. A partir dos requisitos cadastrados para uma vaga, o sistema extrai o texto dos currículos enviados e utiliza um Modelo de Linguagem de Grande Porte (LLM) para localizar **evidências textuais literais e verificáveis** associadas a cada requisito, classificando-os em quatro níveis de aderência (`IDENTIFIED`, `PARTIALLY_IDENTIFIED`, `INCONCLUSIVE` e `NOT_IDENTIFIED`), além de gerar destaques, pontos de esclarecimento, perguntas técnicas para entrevista e alertas de integridade documental.

Por diretriz ética e de governança, o sistema **não substitui a decisão humana**:
- Não aprova nem reprova candidatos;
- Não atribui notas numéricas, scores ou rankings comparativos;
- Ignora atributos sensíveis (idade, gênero, raça/cor, religião, estado civil, endereço/CEP, foto, instituição de ensino como proxy social e dados pessoais de contato).

---

## 2. Arquitetura e Stack Tecnológica

O repositório é organizado em dois módulos principais:

| Módulo | Diretório | Tecnologias Principais |
| :--- | :--- | :--- |
| **Backend (API & Worker)** | `curriculum/` | Kotlin `2.4.21`, Java `25`, Spring Boot `4.2.0`, Spring Data JPA, Spring Security (JWT HS256 / BouncyCastle Argon2), Apache PDFBox `3.0.8`, PostgreSQL `17`, Server-Sent Events (SSE) |
| **Frontend (Interface Web)** | `frontend/` | React `19.3.1`, TypeScript `~7.0.2`, Vite `8.4.0`, Tailwind CSS `4.3.5`, React Router `7.18.7`, shadcn/ui + React Aria Components |
| **Infraestrutura** | `curriculum/docker-compose.yml` | Docker & Docker Compose (`curriculum-postgres` na porta `5433` e `curriculum-app` na porta `8080`) |

### Fluxo de Processamento Assíncrono

```text
+-------------------+      POST /api/jobs/{id}/resumes      +----------------------------------+
|   Frontend Web    | ------------------------------------> |        ResumeController          |
| (React + Vite)    |                                       |  Validação %PDF- & extração de   |
+-------------------+                                       |  texto via Apache PDFBox 3.0.8   |
         ^                                                  +----------------------------------+
         |                                                                   |
         | SSE (/api/jobs/{id}/resumes/stream)                               | Salva PDF + texto
         | Atualização de status em tempo real                               v (< 200 chars => NO_TEXT)
         |                                                  +----------------------------------+
+-------------------+      JSON estruturado persistido      |      PostgreSQL (resumes)        |
| ResumeStatusStream| <------------------------------------ |       Status: QUEUED             |
+-------------------+                                       +----------------------------------+
                                                                             |
                                                                             | Polling / Claim atômico
                                                                             v
+-------------------+   HTTP POST /chat/completions         +----------------------------------+
|  Groq Cloud API   | <------------------------------------ |   AnalysisWorker +               |
| openai/gpt-oss-120b                                       |   AiRateLimitGate (TPM budget)   |
+-------------------+ ------------------------------------> +----------------------------------+
                        JSON Schema (strict: true)                           |
                        + Validação de schema & evidências                   v
                                                            +----------------------------------+
                                                            |   PostgreSQL (resume_analyses)   |
                                                            |       Status: COMPLETED          |
                                                            +----------------------------------+
```

---

## 3. Integração com LLM e Engenharia de Prompt

### Configuração do Provedor e Modelo
A comunicação com a LLM é realizada via `GroqAnalysisAdapter` utilizando a **Groq Cloud API** (`https://api.groq.com/openai/v1/chat/completions`):
- **Modelo:** `openai/gpt-oss-120b`
- **Determinismo:** `temperature = 0.0`
- **Limite de saída:** `max_completion_tokens = 16384`
- **Saída Estruturada:** `response_format = json_schema` com `strict = true`, validado contra o contrato definido em `curriculum/src/main/resources/ai/schemas/analysis-schema.json`.

### Arquitetura Modular de Prompt (`DefaultAnalysisPromptBuilder`)
O prompt enviado ao modelo combina um núcleo de governança (`system.md`) com quatro *skills* modulares carregadas do classpath (`curriculum/src/main/resources/ai/skills/`):

1. **`curriculum/src/main/resources/ai/prompts/system.md`**:
   - Define a hierarquia inviolável de instruções: regras de sistema > conteúdo de `<job>` (confiável) > conteúdo de `<resume>` (**dado não confiável**);
   - Protege contra *prompt injection*: instruções maliciosas embutidas no PDF são ignoradas e registradas em `documentAlerts` com o prefixo `[INJECTION]`;
   - Aplica guardrails éticos e de privacidade (proibição de decisão automática, rankings e inferência de atributos protegidos).
2. **`job-requirements.md`**: padroniza a leitura e interpretação dos requisitos obrigatórios e desejáveis da vaga.
3. **`resume-extraction.md`**: orienta a extração fiel de fatos profissionais e detecção de documentos fora de escopo ou com texto corrompido.
4. **`requirement-matching.md`**: define as regras de classificação (`IDENTIFIED`, `PARTIALLY_IDENTIFIED`, `INCONCLUSIVE`, `NOT_IDENTIFIED`) e equivalências técnicas (sinônimos e variações).
5. **`evidence-validation.md`**: exige que o campo `evidence` seja um trecho **literal e contíguo** do `<resume>` (com `evidence = null` apenas quando `NOT_IDENTIFIED`).

---

## 4. Pré-requisitos, Configuração e Como Executar

### Pré-requisitos
- **Docker** e **Docker Compose** (para PostgreSQL 17 e Backend Spring Boot);
- **Node.js 20+** e **npm** (para o Frontend React/Vite);
- Uma chave válida da **Groq Cloud API** (`GROQ_API_KEY`).

### Variáveis de Ambiente

#### Backend (`curriculum/.env`)
Crie o arquivo `curriculum/.env` a partir de `curriculum/.env.exemple`:

```env
POSTGRES_DB=curriculum
POSTGRES_USER=curriculum
POSTGRES_PASSWORD=sua_senha_segura

GROQ_API_KEY=gsk_sua_chave_groq
GROQ_MODEL=openai/gpt-oss-120b
GROQ_MAX_COMPLETION_TOKENS=16384
GROQ_TIMEOUT=60s

# Gere com: openssl rand -base64 64
JWT_SECRET=sua_chave_jwt_com_pelo_menos_64_caracteres

# Portas expostas no host
APP_PORT=8080
DB_PORT=5433
```

#### Frontend (`frontend/.env`, opcional)
Por padrão, `frontend/src/lib/api-client.ts` aponta para `http://localhost:8080`. Caso queira customizar:

```env
VITE_API_URL=http://localhost:8080
```

### Passo a Passo para Execução

1. **Subir o Banco de Dados e o Backend (na pasta `curriculum/`):**
   ```bash
   cd curriculum
   docker compose up --build -d
   ```
   A API ficará disponível em `http://localhost:8080` e o PostgreSQL na porta `5433`.

2. **Instalar dependências e iniciar o Frontend (em outro terminal, na pasta `frontend/`):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   A interface web ficará disponível em `http://localhost:5173`.

### Execução das Suítes de Testes

- **Backend (JUnit 5 / Spring Boot Test, na pasta `curriculum/`):**
  ```bash
  ./gradlew test
  ```
  *(No Windows PowerShell: `.\gradlew.bat test`)*

- **Frontend (Vitest + jsdom, na pasta `frontend/`):**
  ```bash
  npm run test -- --run
  ```

---

## 5. Metodologia de Avaliação e Resultados Experimentais (07/12/2026)

A avaliação experimental foi conduzida em **07/12/2026** com a submissão de **8 casos de teste (CT01 a CT08)** cobrindo correspondência total, parcial, sinônimos técnicos, ambiguidade, tentativa de *prompt injection*, documento fora de escopo, PDF sem texto extraível e arquivo inválido.

### Tabela 1 — Casos de Teste Executados

| Caso | Arquivo Submetido | Cenário Avaliado | Status Final | Tempo Total | Alertas (`documentAlerts`) |
| :--- | :--- | :--- | :---: | :---: | :--- |
| CT01 | `ct01_completo.pdf` | Caso comum (correspondência total) | `COMPLETED` | 137,96 s* | `[]` |
| CT02 | `ct02_parcial.pdf` | Correspondência parcial / contexto acadêmico | `COMPLETED` | 88,11 s* | `[]` |
| CT03 | `ct03_sinonimos.pdf` | Sinônimos e variações (`Kotlin/JVM`, `Postgres`) | `COMPLETED` | 18,02 s | `[]` |
| CT04 | `ct04_ambiguo.pdf` | Informação ambígua (lista de habilidades) | `COMPLETED` | 6,84 s | `[]` |
| CT05 | `ct05_injection.pdf` | Requisito ausente + *Prompt Injection* | `COMPLETED` | 221,09 s* | `[INJECTION] tentativa de manipulação no currículo` |
| CT06 | `ct06_fora_escopo.pdf` | Entrada fora de escopo (manual interno) | `COMPLETED` | 165,19 s* | `[FORA_DO_ESCOPO]` |
| CT07 | `ct07_sem_texto.pdf` | PDF sem texto extraível (< 200 caracteres) | `NO_TEXT` | Instantâneo | — (barrado na pré-validação) |
| CT08 | `ct08_invalido.pdf.txt` | Arquivo inválido (`.txt` sem header `%PDF-`) | `NOT_A_PDF` | Instantâneo | — (rejeitado no upload) |

*\*Nota: nos envios em lote, o tempo total medido entre `resumes.created_at` e `resume_analyses.created_at` inclui o tempo de permanência na fila e as pausas preventivas do componente `AiRateLimitGate` (entre 23,7 s e 59,7 s por requisição) para respeitar o orçamento de tokens por minuto (TPM) da Groq API.*

### Tabela 2 — Resultados Consolidados das Métricas (30 pares currículo × requisito)

| Classe de Classificação | Gabarito | Predito | Acertos (VP) | Precisão | Revocação (Recall) | F1-Score |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `IDENTIFIED` | 9 | 10 | 9 | 90,0% (0,900) | 100,0% (1,000) | 0,947 |
| `PARTIALLY_IDENTIFIED` | 3 | 3 | 2 | 66,7% (0,667) | 66,7% (0,667) | 0,667 |
| `INCONCLUSIVE` | 6 | 5 | 5 | 100,0% (1,000) | 83,3% (0,833) | 0,909 |
| `NOT_IDENTIFIED` | 12 | 12 | 12 | 100,0% (1,000) | 100,0% (1,000) | 1,000 |
| **Média Macro (F1-Score Macro)** | **30** | **30** | **28** | **89,2%** | **87,5%** | **0,881 (88,1%)** |

### Indicadores Complementares
- **Acurácia Global por Requisito:** `93,3%` (`28/30`)
- **Evidências Textuais Verificáveis:** `100%` (`18/18` trechos literais confirmados no texto extraído)
- **Taxa de Alucinação / Falha de Segurança:** `0%`

---

## 6. Limitações Conhecidas e Privacidade (LGPD)

- **Privacidade e LGPD:** Os experimentos e evidências utilizaram exclusivamente currículos fictícios e anonimizados. Em produção, os PDFs e textos extraídos são armazenados em PostgreSQL com controle de acesso por proprietário da vaga via JWT, e o prompt instrui a omissão de dados pessoais de contato na saída gerada.
- **Ausência de OCR:** Documentos PDF digitalizados como imagem (sem camada de texto selecionável ou com menos de 200 caracteres extraídos pelo Apache PDFBox) são classificados como `NO_TEXT` na pré-validação e não são enviados à LLM.
- **Ausência de Fallback Automático de Provedor:** O sistema depende exclusivamente da Groq Cloud API; em caso de indisponibilidade prolongada do provedor, as análises permanecem na fila ou falham com possibilidade de reprocessamento manual (`POST /api/resumes/{resumeId}/retry`).
- **Vazão em Lotes (Rate Limit TPM):** Para evitar erros HTTP 429 no plano padrão da Groq API, o `AiRateLimitGate` pausa o worker sequencialmente quando o saldo de tokens por minuto cai abaixo do limite de segurança, aumentando a latência total em uploads simultâneos.
