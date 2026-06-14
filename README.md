# Teoria da Computação

[![LICENSE](https://img.shields.io/github/license/lucaskup/computing-theory-course)](https://github.com/lucaskup/computing-theory-course/blob/main/LICENSE)
[![commit](https://img.shields.io/github/last-commit/lucaskup/computing-theory-course?color=blue)](https://github.com/lucaskup/computing-theory-course/commits/main)
[![PR](https://img.shields.io/badge/PRs-Welcome-red)](https://github.com/lucaskup/computing-theory-course/pulls)
[![GitHub Repo stars](https://img.shields.io/github/stars/lucaskup/computing-theory-course)](https://github.com/lucaskup/computing-theory-course)


## 👀 Sobre esse repositório

Bem-vindo ao repositório oficial da disciplina de Teoria da Computação!
Este espaço centraliza todo o material de aula: apresentações em Beamer, listas de exercícios teóricos, trechos de código de apoio e modelos de prova.

A disciplina é pensada para estudantes de graduação em Ciência da Computação e cursos correlatos, cobrindo os fundamentos formais que sustentam a computação: linguagens, autômatos, máquinas de Turing, computabilidade e os limites do que pode ser decidido por um algoritmo.

Se você vai ministrar uma disciplina de Teoria da Computação, fique à vontade para usar esse material! 🤓👌

Uma versão navegável do material (slides, listas e provas em PDF) está disponível em [`docs/`](docs/) e pode ser publicada via GitHub Pages.

## 🧠 Conteúdo Abordado

O curso está organizado em três unidades, partindo das linguagens regulares até os limites da computação.

### Unidade 0: Introdução
Pasta: [`slides/00-intro`](slides/00-intro)

- Apresentação da disciplina, motivação histórica e visão geral da Teoria da Computação
- Revisão de notação matemática (conjuntos, relações, funções, indução, demonstrações)
- Alfabetos, palavras e linguagens

### Unidade 1: Linguagens e Autômatos
Pasta: [`slides/01-linguagens-automatos`](slides/01-linguagens-automatos) · [`problems/01-linguagens-automatos`](problems/01-linguagens-automatos)

- Linguagens regulares e autômatos finitos (AFD, AFN, AFN com transições‑ε)
- Equivalência entre AFDs e AFNs (construção de subconjuntos)
- Expressões regulares e Teorema de Kleene
- Lema do Bombeamento para linguagens regulares
- Gramáticas e linguagens livres de contexto
- Autômatos com pilha (PDA)
- Lema do Bombeamento para linguagens livres de contexto

### Unidade 2: Teoria da Computação
Pasta: [`slides/02-teoria-computacao`](slides/02-teoria-computacao) · [`problems/02-teoria-computacao`](problems/02-teoria-computacao)

- Máquinas de Turing e suas variantes (não‑determinismo, múltiplas fitas)
- Tese de Church‑Turing, codificação de máquinas e diagonalização
- Linguagens recursivas e recursivamente enumeráveis
- Decidibilidade e o problema da parada
- Redutibilidade (reduções de mapeamento) e problemas indecidíveis

## 📁 Estrutura do Repositório

```text
computing-theory-course/
├── 📂 slides/                       Apresentações em LaTeX/Beamer
│   ├── 00-intro/                    Introdução à disciplina
│   ├── 01-linguagens-automatos/     Linguagens regulares, autômatos, gramáticas
│   ├── 02-teoria-computacao/        Máquinas de Turing, computabilidade
│   ├── SimplePlusTheme/             Tema Beamer customizado
│   ├── code/                        Trechos de código referenciados nos slides
│   ├── img/                         Figuras e diagramas
│   ├── ppt/                         Materiais de origem (PowerPoint, PDFs antigos)
│   ├── utils/                       Preâmbulo e comandos LaTeX compartilhados
│   └── reference.bib                Bibliografia unificada do curso
│
├── 📂 problems/                     Listas de exercícios
│   ├── 00-intro/                    Notação matemática, conjuntos, funções, indução
│   ├── 01-linguagens-automatos/
│   ├── 02-teoria-computacao/
│   └── style/                       Estilo LaTeX compartilhado
│
├── 📂 exams/                        Provas e gabaritos
│
├── 📂 docs/                         Site estático (GitHub Pages) com demos e PDFs
│
├── 📂 build/                        PDFs compilados (gerado pelo Makefile)
│
├── Makefile                         Alvos para compilar listas e provas
├── latexmkrc                        Configuração do latexmk (LuaLaTeX)
└── LICENSE                          Creative Commons BY 4.0
```

## 🛠️ Como Compilar

Os documentos usam **LuaLaTeX** e **latexmk**. Uma instalação TeX completa (por exemplo, `texlive-full` ou MiKTeX) é suficiente.

Compilar todas as listas de exercícios a partir da raiz do repositório:

```bash
make problems
```

Compilar todas as provas (incluindo gabaritos):

```bash
make exams
```

Os PDFs são gerados em `build/`. Para limpar artefatos de compilação:

```bash
make clean-problems
make clean-exams
```

Slides individuais podem ser compilados diretamente com:

```bash
latexmk -lualatex slides/01-linguagens-automatos/01-linguagens_regulares.tex
```

## 🤝 Como Contribuir

Contribuições são muito bem-vindas! Se você encontrar algum erro de digitação, um problema nos exercícios ou tiver alguma sugestão para melhorar o material, sinta-se à vontade para abrir uma Pull Request.

Para contribuir:

- Faça um Fork deste repositório.
- Crie uma nova Branch (`git checkout -b feature/sua-melhoria`).
- Faça o Commit das suas alterações (`git commit -m 'Adiciona melhoria X'`).
- Faça o Push para a sua Branch (`git push origin feature/sua-melhoria`).
- Abra uma Pull Request.

## ⚖️ Licença

Este trabalho está licenciado sob a Creative Commons Attribution 4.0 International License (CC BY 4.0).

Isso significa que você tem a liberdade de:

- **Utilizar**: usar o material para ministrar uma disciplina de Teoria da Computação.
- **Compartilhar**: copiar e redistribuir o material em qualquer suporte ou formato.
- **Adaptar**: remixar, transformar e criar a partir do material para qualquer fim, mesmo que comercial.

Desde que você atribua o devido crédito, forneça um link para a licença e indique se foram feitas alterações.
