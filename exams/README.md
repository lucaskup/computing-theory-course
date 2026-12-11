# `exams/`: Provas

Provas (avaliações) da disciplina de Teoria da Computação. Diferente dos slides
e das listas, cada prova é um documento `article` autônomo (sem classe
compartilhada), usando a mesma pilha de fontes XCharter + `newtxmath[xcharter]`.

## Estrutura

Cada prova tem um arquivo de enunciado e um `_gabarito.tex` pareado com o
gabarito completo:

```text
exams/
├── 2026_1_unidades_0_e_1.tex            Prova das unidades 0 e 1
├── 2026_1_unidades_0_e_1_gabarito.tex   Gabarito da prova acima
├── 2026_1_unidade_2.tex                 Prova da unidade 2
└── 2026_1_unidade_2_gabarito.tex        Gabarito da prova acima
```

Convenção de nomes: `<ano>_<semestre>_<unidades>.tex`. O CI compila os
gabaritos localmente, mas os **exclui** do site público publicado no
GitHub Pages, para que apenas os enunciados fiquem acessíveis.

## Como compilar

A partir da **raiz do repositório**:

```bash
make exams             # compila todas as provas (incluindo gabaritos)
make clean-exams       # latexmk -C nas provas

# arquivo único:
latexmk -lualatex exams/2026_1_unidade_2.tex
```

Os PDFs são gerados em `build/`.

## Convenções de autoria

- Conteúdo em português (pt-BR). As questões objetivas seguem as mesmas regras
  anti-vazamento das listas: alternativas equilibradas, sem justificativa
  embutida na alternativa correta.
- Os pontos das questões devem somar o total declarado da prova.
