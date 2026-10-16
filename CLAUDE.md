# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Working with the user

Before planning or executing a task, ask clarifying questions whenever any aspect of the request is ambiguous (scope, target file, audience level, language, length, intended unit, etc.). Do not guess and proceed silently. If the request is fully unambiguous, you may skip this and act directly.

## Repository purpose

LaTeX source for a Brazilian (Portuguese) "Teoria da Computação" course at PUCRS, taught by Prof. Lucas S. Kupssinskü. Three artifact families coexist:

- `slides/` — Beamer presentations, one `.tex` per lecture, organised by unit (`00-intro`, `01-linguagens-automatos`, `02-teoria-computacao`). Original PowerPoint sources live under `slides/ppt/<unit>/` and are not compiled.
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

## Rendering PDFs and PPTX to PNG (visual inspection)

When the user asks for a visual inspection of a compiled deck or a legacy `.pptx`, render to PNG and use the `Read` tool on the resulting file (it accepts images).

**PDF → PNG**, use `pdftoppm` (poppler, ships with TeX Live 2025, already on PATH):

```bash
# all pages
pdftoppm -png -r 120 build/01-automatos.pdf /tmp/out/automatos
# specific range (first arg after -f / -l is 1-indexed)
pdftoppm -png -r 120 -f 1 -l 3 build/01-automatos.pdf /tmp/out/automatos
```

Output filenames are `<prefix>-NN.png` (zero-padded). `-r 120` is a good default DPI for inspection, bump to 150 for fine detail.

**PPTX → PNG**, no LibreOffice on this machine, use Microsoft PowerPoint via COM from PowerShell. Run via the `PowerShell` tool:

```powershell
$ppt = New-Object -ComObject PowerPoint.Application
$pres = $ppt.Presentations.Open("C:\absolute\path\to\file.pptx", $true, $true, $false)
$out = "C:\absolute\path\to\out_dir"
New-Item -ItemType Directory -Force -Path $out | Out-Null
# single slide
$pres.Slides.Item(1).Export("$out\slide1.png", "PNG", 1280, 720)
# or all slides
# foreach ($s in $pres.Slides) { $s.Export("$out\slide$($s.SlideIndex).png", "PNG", 1280, 720) }
$pres.Close(); $ppt.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null
```

Notes: `Open(file, ReadOnly, Untitled, WithWindow)` with `WithWindow=$false` keeps PowerPoint headless. Always pass absolute Windows paths (the COM call does not understand MSYS `/c/...` paths). Always `Close()` and `Quit()` to avoid orphaned PowerPoint processes.

The legacy `.pptx` decks (each lecture's original source) live under `slides/ppt/<unit>/`. Authoring tasks frequently start by inspecting one of those decks visually before producing a Beamer rewrite under `slides/<unit>/`.

### Mandatory visual inspection after authoring TikZ

After authoring or editing any slide that contains non-trivial TikZ (Venn diagrams, graphs, custom node layouts, multi-panel figures, anything where coordinates were chosen by hand), the conversion is **not done** until you have:

1. Recompiled the deck with `latexmk -lualatex slides/<unit>/<file>.tex`.
2. Rendered the affected page(s) to PNG with `pdftoppm -png -r 140 -f N -l N build/<file>.pdf build/preview/<name>` and read the PNG.
3. Compared the result against the corresponding pptx slide rendered under `build/preview/aulaXX/slideNN.png`.

LaTeX will compile syntactically valid TikZ that is visually broken (overlapping labels, nodes outside the expected region, illegible font sizes). Compiler success is not evidence of correctness for diagrams, only the rendered PNG is. Rule of thumb: if a slide was worth drawing in TikZ, it is worth one extra render+read cycle before marking the conversion complete.

## CI behaviour worth knowing

- The compile loop in `latex-ci.yml` finds candidates with `find … -name '*.tex' | xargs grep -l '\documentclass'`, then **excludes** `slides/deprecated/`, `slides/teste.tex`, `slides/testetikz.tex`, and any `*_gabarito.tex`. New scratch files matching those patterns won't be built; new top-level `.tex` files anywhere else will.
- Lint step parses every `build/*.log` for undefined references, undefined citations, and overfull hboxes. These are advisory (`::warning`) only, they never fail the build. Only a non-zero `latexmk` exit fails CI.
- On `push` to `main`, compiled PDFs deploy to `gh-pages` from `deploy/` (slides flat, problems grouped by module subdir, exams flat, gabaritos excluded).

## Document architecture

**Slides** (`slides/**/*.tex`) all start with:
```latex
\documentclass[aspectratio=169,xcolor=dvipsnames]{beamer}
\input{slides/utils/preamble}
\input{slides/utils/custom-commands}
```
- `slides/utils/preamble.tex` is the single source of truth for fonts (XCharter via fontspec plus `newtxmath[xcharter]` for math, requires LuaLaTeX), the SimplePlus beamer theme (loaded from `slides/SimplePlusTheme/`), pgfplots/tikz libraries, the `vscode-light` listings style, and minted configuration. Don't re-`\usepackage` things already in the preamble.
- `slides/reference.bib` is the unified bibliography. `biber` is configured with `--input-directory slides` so all decks resolve it.
- `slides/img/` is the shared figure root, `slides/code/` holds code snippets referenced from `\lstinputlisting`, `slides/ppt/` holds source PowerPoint originals (not compiled).

**Problems** (`problems/**/*.tex`) use `\documentclass{tcproblemset}` (`problems/style/tcproblemset.cls`, a KOMA `scrartcl` class with XCharter fonts, running header from `\title`/`\subtitle`, footer with the professor's name). Each lista sets `\title{<topic>}` and `\subtitle{Lista de Exercícios NN}` before `\begin{document}`; the body starts directly with content (no `\chapter`/`\maketitle`).

**Exams** are standalone `article` documents (no shared style file) using the XCharter + `newtxmath[xcharter]` font stack. The `_gabarito.tex` variant of each prova holds the answer key and is filtered out of the public deploy pipeline.

## Interactive demos (`docs/`)

`docs/` is the static course site deployed wholesale to `gh-pages` (the CI deploy step copies `docs/.` into `deploy/`, so new demo folders ship automatically). Besides `index.html`/`style.css` (Dracula dark theme by default, with a light/dark toggle persisted in `localStorage` under the `data-theme` attribute, same mechanism as the deep-learning course), each lecture can have an interactive demo at `docs/<slug>/` following the pattern ported from the deep-learning course:

- `docs/<slug>/index.html` + `docs/<slug>/js/sectionN-*.js`, one JS module per page section. Vanilla JS only, no CDN, prose in pt-BR using the exact notation and the concrete examples (automata, grammars, machines) of the corresponding lecture deck.
- Shared infrastructure in `docs/shared/`: `demo.css` (panels, controls, canvas layout), `js/plot.js` (canvas helpers: `setup`, `frame`, `axes`, `mathText`, `heatmap`, theme colors read from CSS variables), `js/automata.js` (state-diagram rendering: states, accept double circles, curved/loop edges, active highlights) and `js/boot.js` (shared rAF ticker + section initialisation, must be the **last** `defer` script on the page).
- Namespace is `window.TC`; each section registers itself with `TC.sections.push({name, init})`.
- A demo is linked from its lecture card in `docs/index.html` with `<a class="exercise-chip chip-demo" href="<slug>/">🎛️ Demo Interativa</a>`.

## Conventions

- Course content is written in **Portuguese (pt-BR)**. Code identifiers, file names, and git history stay in English/snake_case (`01-linguagens_regulares.tex`, `lista02_expressoes_regulares_lema_bombeamento.tex`).
- File numbering inside a unit reflects lecture order (`01-`, `02-`, …). Keep it sequential when adding new material.
- The author block (`\author{Lucas Silveira Kupssinskü}`, `\institute{… PUCRS}`) and `\date{\mespor de \the\year}` macro are conventions across decks, the `\mespor` command is defined in `preamble.tex`.

### Prose style for course content

Avoid `-` and `---` as parenthetical or explanatory punctuation in slide body text, problem statements, exam questions, and gabarito explanations. Introduce clarifications with a comma, with parentheses, or after a colon. This rule applies to authored prose only, hyphens in compound terms (`livre-de-contexto`, `não-determinístico`), filenames, code listings, math, and numeric ranges stay as written.

Avoid constructions that first state what something is not and only then state what it is ("X não é A, é B", "não se trata de A, mas de B", "mais do que A, é B"). State the positive claim directly ("X é B"). If contrasting with a common misconception is pedagogically necessary, make it a separate sentence after the direct statement rather than the lead-in.

Avoid noun + adjective pairs where the adjective only signals importance, judgement, or degree instead of adding technical content: "problema concreto", "ideia central", "diferença crítica", "assimetria importante", "propriedade interessante", "consequência absurda", "componente fundamental", "pico claro", "pequeno MLP", "cuidado extra", "especialmente fácil", "exemplo real". Drop the adjective or rewrite the sentence so the claim stands on its own ("um MLP aplicado a cada posição", "O modelo aprende a copiar"). Keep adjectives that carry a technical meaning the sentence needs: "produto escalar", "máscara causal", "limite superior bem definido", "$d$ grande", "dicionário suave" (as the name of an analogy). Block and frame titles follow the same rule ("Consequência", not "Consequência absurda").

### Objective-question authoring (problem sets and exams)

Objective questions (multiple choice, true/false) must not let a student guess the answer without understanding the content. Two common leakage patterns to avoid:

1. **Information asymmetry between alternatives.** All distractors should look as plausible and as informative as the correct option. The correct alternative cannot be the one that names the right concept while the others are vague or visibly wrong, and it cannot be markedly longer or more detailed (the "longest answer is correct" heuristic). Match length, register, and specificity across all options.
2. **Over-explained correct alternative.** Do not embed the justification, definition, or hint inside the correct option. Reasoning, derivations, and "why this is right" belong in the gabarito (the `_gabarito.tex` answer key), never in the question stem or the alternative text shown to students.

When generating or reviewing objective items, sanity-check by reading only the alternatives (without the stem): if the correct one is identifiable from length, vocabulary, or self-contained explanation alone, rewrite it.
