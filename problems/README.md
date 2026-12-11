# `problems/`: Listas de Exercícios

Listas de exercícios da disciplina de Teoria da Computação, organizadas pela
mesma numeração de unidades dos slides. Cada lista usa
`\documentclass{tcproblemset}` (definido em [`style/tcproblemset.cls`](style/tcproblemset.cls))
e mistura questões objetivas (múltipla escolha) com questões dissertativas.

## Estrutura

```text
problems/
├── 00-intro/                    Notação matemática, conjuntos, relações, funções, indução
├── 01-linguagens-automatos/     Linguagens regulares, expressões regulares, lema do bombeamento, LLC
├── 02-teoria-computacao/        Computabilidade, tese de Church-Turing, redutibilidade
└── style/                       Classe LaTeX compartilhada (tcproblemset.cls)
```

Algumas listas têm um arquivo `*_gabarito.tex` correspondente com o gabarito
completo. O CI compila os gabaritos localmente, mas os exclui do site público
publicado no GitHub Pages.

## Como compilar

Sempre a partir da **raiz do repositório** (o `latexmkrc` adiciona
`problems/style//` ao `TEXINPUTS`):

```bash
make problems          # compila todas as listas com \documentclass
make clean-problems    # latexmk -C nas listas + remove build/

# arquivo único:
latexmk -lualatex problems/01-linguagens-automatos/lista01_linguagens_regulares.tex
```

Os PDFs são gerados em `build/`.

## Convenções de autoria

- Conteúdo em português (pt-BR); nomes de arquivo em inglês/snake_case
  (`listaNN_<topico>.tex`), numerados em ordem dentro de cada unidade.
- Questões objetivas devem ter alternativas equilibradas: a alternativa correta
  não pode ser identificável por comprimento, vocabulário ou explicação
  embutida. A justificativa fica no gabarito, nunca no enunciado.
- Evite `-` e `---` como pontuação explicativa no texto das questões; prefira
  vírgula, parênteses ou dois-pontos.
