# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, Copilot, and others that follow the AGENTS.md convention) when working with code in this repository.

## Working with the user

Before planning or executing a task, ask clarifying questions whenever any aspect of the request is ambiguous (scope, target file, audience level, language, length, intended unit, etc.). Do not guess and proceed silently. If the request is fully unambiguous, you may skip this and act directly.

## Repository purpose

LaTeX source for a Brazilian (Portuguese) "Teoria da Computação" course at PUCRS, taught by Prof. Lucas S. Kupssinskü. Three artifact families coexist:

- `slides/` — Beamer presentations, one `.tex` per lecture, organised by unit (`00-intro`, `01-linguagens-automatos`, `02-teoria-computacao`).
- `problems/` — Problem sets (`listaNN_*.tex`), organised by the same unit numbering.
- `exams/` — Provas. Each prova has a paired `_gabarito.tex` (answer key) that CI builds locally but excludes from the public deploy.

## Build commands

Everything is LuaLaTeX + latexmk + `-shell-escape` (minted needs it). Always run from the **repo root**, never from inside a subdirectory, because slides use repo-relative `\input{slides/utils/preamble}` paths and problem sets resolve `\documentclass{tcproblemset}` through the `TEXINPUTS` path that `latexmkrc` adds (`problems/style//`).

```bash
make problems          # compile every problems/**/*.tex with \documentclass
make exams             # compile every exams/**/*.tex (includes _gabarito.tex)
make clean-problems    # latexmk -C on problems + remove build/
make clean-exams       # latexmk -C on exams

# Single file (slides, problems, or exams — same invocation):
latexmk -lualatex slides/01-linguagens-automatos/01-linguagens_regulares.tex
```

PDFs land in `build/` (set by `latexmkrc`'s `$out_dir = 'build'`). The same `latexmkrc` enables `-shell-escape` for lualatex and points biber at the `slides/` directory for the shared `reference.bib`.

There is no `make slides` target, slides are compiled individually or through CI. CI compiles slides, problems, and exams in one pass (`.github/workflows/latex-ci.yml`).

## Rendering PDFs to PNG (visual inspection)

Render compiled PDFs with `pdftoppm` and inspect the resulting PNG files with the available image-viewing tool:

```bash
pdftoppm -png -r 120 build/01-linguagens_regulares.pdf /tmp/automatos
pdftoppm -png -r 120 -f 1 -l 3 build/01-linguagens_regulares.pdf /tmp/automatos
```

Page numbers are 1-indexed. Output filenames have a page-number suffix. Use `-r 150` when finer detail is needed.

### Mandatory visual inspection after authoring TikZ

After authoring or editing any slide that contains non-trivial TikZ (Venn diagrams, graphs, custom node layouts, multi-panel figures, anything where coordinates were chosen by hand), the conversion is **not done** until you have:

1. Recompiled the deck with `latexmk -lualatex slides/<unit>/<file>.tex`.
2. Rendered the affected page(s) to PNG with `pdftoppm -png -r 140 -f N -l N build/<file>.pdf build/preview/<name>` and read the PNG.
3. Checked that the rendered diagram has legible labels, no overlaps, and the intended layout.

LaTeX will compile syntactically valid TikZ that is visually broken (overlapping labels, nodes outside the expected region, illegible font sizes). Compiler success is not evidence of correctness for diagrams, only the rendered PNG is. Rule of thumb: if a slide was worth drawing in TikZ, it is worth one extra render+read cycle before marking the conversion complete.

## CI behaviour worth knowing

- The compile loop in `latex-ci.yml` finds candidates with `find … -name '*.tex' | xargs grep -l '\documentclass'`, then **excludes** `slides/deprecated/`, `slides/teste.tex`, `slides/testetikz.tex`, and any `*_gabarito.tex`. New scratch files matching those patterns won't be built; new top-level `.tex` files anywhere else will.
- Lint step parses every `build/*.log` for undefined references, undefined citations, and overfull hboxes. These are advisory (`::warning`) only, they never fail the build. Only a non-zero `latexmk` exit fails CI.
- A `push` to `main` or a pull request only compiles, to validate the sources. Publishing to GitHub Pages happens when a GitHub release is published or on manual `workflow_dispatch` (Actions tab / `gh workflow run latex-ci.yml`): compiled PDFs deploy from `deploy/` (slides flat, problems grouped by module subdir, exams flat, gabaritos excluded). The site is published from a workflow artifact (`actions/upload-pages-artifact` + `actions/deploy-pages`, Pages source "GitHub Actions"), so there is no `gh-pages` branch and no PDF enters git history. The `github-pages` environment must allow `main` and the `v*` tags to deploy.

## Document architecture

**Slides** (`slides/**/*.tex`) all start with:
```latex
\documentclass[aspectratio=169,xcolor=dvipsnames]{beamer}
\input{slides/utils/preamble}
\input{slides/utils/custom-commands}
```
- `slides/utils/preamble.tex` is the single source of truth for fonts (XCharter via fontspec plus `newtxmath[xcharter]` for math, requires LuaLaTeX), the SimplePlus beamer theme (loaded from `slides/SimplePlusTheme/`), pgfplots/tikz libraries, the `vscode-light` listings style, and minted configuration. Don't re-`\usepackage` things already in the preamble.
- `slides/reference.bib` is the unified bibliography. `biber` is configured with `--input-directory slides` so all decks resolve it.
- `slides/img/` is the shared figure root, `slides/code/` holds code snippets referenced from `\lstinputlisting`.

**Problems** (`problems/**/*.tex`) use `\documentclass{tcproblemset}` (`problems/style/tcproblemset.cls`, a KOMA `scrartcl` class with XCharter fonts, running header from `\title`/`\subtitle`, footer with the professor's name). Each lista sets `\title{<topic>}` and `\subtitle{Lista de Exercícios NN}` before `\begin{document}`; the body starts directly with content (no `\chapter`/`\maketitle`).

**Exams** are standalone `article` documents (no shared style file) using the XCharter + `newtxmath[xcharter]` font stack. The `_gabarito.tex` variant of each prova holds the answer key and is filtered out of the public deploy pipeline.

## Interactive demos (`docs/`)

`docs/` is the static course site deployed wholesale to GitHub Pages (the CI deploy step copies `docs/.` into `deploy/`, so new demo folders ship automatically). Besides `index.html`/`style.css` (Dracula dark theme by default, with a light/dark toggle persisted in `localStorage` under the `data-theme` attribute, and an optional Omarchy palette selected with `data-palette="omarchy"` on `<html>`, same mechanism as the deep-learning course and the personal site), each lecture can have an interactive demo at `docs/<slug>/` following the pattern ported from the deep-learning course:

- `docs/<slug>/index.html` + `docs/<slug>/js/sectionN-*.js`, one JS module per page section. Vanilla JS only, no CDN, prose in pt-BR using the exact notation and the concrete examples (automata, grammars, machines) of the corresponding lecture deck.
- Shared infrastructure in `docs/shared/`: `demo.css` (panels, controls, canvas layout), `js/plot.js` (canvas helpers: `setup`, `frame`, `axes`, `mathText`, `heatmap`, theme colors read from CSS variables), `js/automata.js` (state-diagram rendering: states, accept double circles, curved/loop edges, active highlights), `js/toggles.js` (light/dark toggle, footer palette switch, favicon swap; loaded on the home page and on every demo) and `js/boot.js` (shared rAF ticker + section initialisation, must be the **last** `defer` script on the page).
- Namespace is `window.TC`; each section registers itself with `TC.sections.push({name, init})`.
- A demo is linked from its lecture card in `docs/index.html` with `<a class="exercise-chip chip-demo" href="<slug>/"><svg class="icon" aria-hidden="true"><use href="#i-sliders"/></svg> Demo Interativa</a>`.
- Theme and palette: the inline script in each page's `<head>` applies `data-theme` and `data-palette` before first paint from the `localStorage` keys `theme` and `palette`, which are shared with `lucaskup.github.io` (same origin). The Omarchy rules (Tokyo Night colours, square corners, 1px borders, JetBrains Mono on headings and UI labels) live in the final `@media screen` block of `style.css`, including the rules for the demos. `plot.js` redraws the canvases when either attribute changes. Fonts are self-hosted in `docs/fonts/` (Inter, JetBrains Mono). The default favicon is the inline Σ data URI of each page; `docs/favicon-omarchy.svg` replaces it under the Omarchy palette.
- Icons: line SVGs with the `.icon` class (`stroke: currentColor`), referenced with `<svg class="icon" aria-hidden="true"><use href="#i-name"/></svg>` from the sprite declared right after `<body>` on each page (`i-file`, `i-sliders`, `i-play`, `i-book` on the home page; `i-play`, `i-pause`, `i-step`, `i-step-back`, `i-dice`, `i-bulb`, `i-check`, `i-x` on the demos). Do not use colour emoji in HTML, CSS, or JS strings. A button with an icon is `<svg …/> <span>label</span>`; JS changes it with `TC.btnLabel(btn, icon, text)` and builds icon markup with `TC.icon(name)` (both in `plot.js`), never with `textContent` on the button. Text glyphs that stay as text (`↺`, and `▶` in CSS `content`) carry the variation selector U+FE0E. Help text cites a button by its label in quotes.

## Skills available for content authoring

Three skills generate course material end-to-end and follow the conventions in this file. Prefer them over hand-writing scaffolding:

- `create-beamer-slide`: new lecture slide deck.
- `create-problem-set`: new `lista` for a unit.
- `create-exam`: new prova + gabarito pair.

A fourth skill, `course-review`, covers the review of batch changes: after a change that touches several frames, questions, or documents, use it instead of asking the user to open PDFs. It lives outside this repository, in `~/Projects/courses/course-review/` (shared by the three courses), and writes nothing to `build/`. The full cycle is in that directory's `SKILL.md`.

## Conventions

- Course content is written in **Portuguese (pt-BR)**. Code identifiers, file names, and git history stay in English/snake_case (`01-linguagens_regulares.tex`, `lista02_expressoes_regulares_lema_bombeamento.tex`).
- File numbering inside a unit reflects lecture order (`01-`, `02-`, …). Keep it sequential when adding new material.
- The author block (`\author{Lucas Silveira Kupssinskü}`, `\institute{… PUCRS}`) and `\date{\mespor de \the\year}` macro are conventions across decks, the `\mespor` command is defined in `preamble.tex`.

### Prose style for course content

Avoid `-` and `---` as parenthetical or explanatory punctuation in slide body text, problem statements, exam questions, and gabarito explanations. Introduce clarifications with a comma, with parentheses, or after a colon. This rule applies to authored prose only, hyphens in compound terms (`livre-de-contexto`, `Turing-reconhecível`), filenames, code listings, math, and numeric ranges stay as written.

Avoid constructions that first state what something is not and only then state what it is ("X não é A, é B", "não se trata de A, mas de B", "mais do que A, é B"). State the positive claim directly ("X é B"). If contrasting with a common misconception is pedagogically necessary, make it a separate sentence after the direct statement rather than the lead-in.

Avoid noun + adjective pairs where the adjective only signals importance, judgement, or degree instead of adding technical content: "problema concreto", "ideia central", "diferença crítica", "assimetria importante", "propriedade interessante", "consequência absurda", "componente fundamental", "pico claro", "pequeno MLP", "cuidado extra", "especialmente fácil", "exemplo real". Drop the adjective or rewrite the sentence so the claim stands on its own ("um MLP aplicado a cada posição", "O modelo aprende a copiar"). Keep adjectives that carry a technical meaning the sentence needs: "produto escalar", "máscara causal", "limite superior bem definido", "$d$ grande", "dicionário suave" (as the name of an analogy). Block and frame titles follow the same rule ("Consequência", not "Consequência absurda").

### Objective-question authoring (problem sets and exams)

Objective questions (multiple choice, true/false) must not let a student guess the answer without understanding the content. Two common leakage patterns to avoid:

1. **Information asymmetry between alternatives.** All distractors should look as plausible and as informative as the correct option. The correct alternative cannot be the one that names the right concept while the others are vague or visibly wrong, and it cannot be markedly longer or more detailed (the "longest answer is correct" heuristic). Match length, register, and specificity across all options.
2. **Over-explained correct alternative.** Do not embed the justification, definition, or hint inside the correct option. Reasoning, derivations, and "why this is right" belong in the gabarito (the `_gabarito.tex` answer key), never in the question stem or the alternative text shown to students.

When generating or reviewing objective items, sanity-check by reading only the alternatives (without the stem): if the correct one is identifiable from length, vocabulary, or self-contained explanation alone, rewrite it.
