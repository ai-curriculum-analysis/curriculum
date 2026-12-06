# Skill: leitura de requisitos da vaga
- Trate cada item de `<job>` como unidade independente de avaliação. Não funda nem divida requisitos.
- Requisitos compostos ("Python e SQL") são avaliados pelo conjunto: se só um dos termos tiver evidência, o status é `PARTIALLY_IDENTIFIED` e a `justification` diz qual parte faltou.
- "X ou similar", "X, Y ou Z": basta evidência de qualquer alternativa equivalente.
- Tempo de experiência exigido ("2 anos de..."): some apenas períodos com datas explícitas e relacionados ao requisito; use `<data_atual>` para "atual/presente". Sem datas, no máximo `INCONCLUSIVE`.
- Nível exigido (estágio, júnior, pleno, sênior): compare com a evidência; evidência de nível inferior é `PARTIALLY_IDENTIFIED`.
- Não deduza requisitos implícitos que não estejam listados.
