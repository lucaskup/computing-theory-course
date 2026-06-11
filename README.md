# `docs/` , site estático do curso

Este diretório contém o site estático servido em
[lucaskup.github.io/computing-theory-course](https://lucaskup.github.io/computing-theory-course/).
A CI publica o conteúdo na branch `gh-pages` a cada push para `main`,
copiando `index.html`, `style.css` e os arquivos de `assets/` (exceto
`*.py`) para a raiz do site, junto com os PDFs compilados de
`slides/`, `problems/` e `exams/`.

Estrutura:

```text
docs/
├── index.html                  Página principal (listagem de aulas e provas)
├── style.css                   Estilos (paleta Dracula, Segoe UI)
└── assets/
    ├── og-image.png            Preview social (Open Graph / Twitter Card)
    └── generate_og_image.py    Script Python que regenera og-image.png
```

## Imagem de preview social (Open Graph)

A `assets/og-image.png` é a imagem exibida quando o link do site é
compartilhado em redes sociais e mensageiros (WhatsApp, LinkedIn,
Twitter, Slack, Discord, etc.). Ela está referenciada em
`docs/index.html` pelas tags `og:image` e `twitter:image`.

Preview atual:

![Preview social do curso, fundo escuro com o título "Teoria da Computação", autômato de três estados e fita de máquina de Turing](assets/og-image.png)

### Requisitos obrigatórios

A imagem **precisa** ter exatamente **1200x630 pixels** (proporção
1.91:1). Esse é o tamanho recomendado pelo Open Graph e adotado por
Facebook, LinkedIn, Twitter (`summary_large_image`) e Slack. As tags
`<meta property="og:image:width" content="1200" />` e
`<meta property="og:image:height" content="630" />` em
`docs/index.html` declaram essa dimensão, então qualquer substituição
deve manter o mesmo tamanho, senão os crawlers podem recortar ou
rejeitar a imagem.

Outras restrições práticas:

- formato PNG ou JPG (PNG é o atual, melhor para texto nítido),
- peso abaixo de 8 MB (o atual fica em torno de 40 KB),
- texto importante longe das bordas, parte das plataformas faz
  recorte central em proporções diferentes,
- contraste suficiente para leitura em fundos claros e escuros.

### Como regenerar a imagem

O script `assets/generate_og_image.py` produz a versão atual usando
Pillow. Para regenerar, a partir da raiz do repositório:

```bash
python docs/assets/generate_og_image.py
```

O script grava `docs/assets/og-image.png` (1200x630). As cores e a
tipografia replicam a paleta Dracula e a Segoe UI Bold de
`docs/style.css`, então alterações de identidade visual devem ser
feitas tanto no CSS quanto no script para manter coerência.

### Substituindo por outra imagem

Para usar uma imagem totalmente diferente (foto, ilustração externa),
basta sobrescrever `docs/assets/og-image.png` mantendo o nome e o
tamanho 1200x630. Após a substituição:

1. valide a dimensão localmente:
   ```bash
   python -c "from PIL import Image; print(Image.open('docs/assets/og-image.png').size)"
   ```
2. confirme que o resultado é `(1200, 630)`,
3. teste o preview em
   [opengraph.xyz](https://www.opengraph.xyz/) ou no
   [Validador do Facebook](https://developers.facebook.com/tools/debug/)
   após o deploy para `gh-pages`.

Se o autor (`og:image:alt`) também mudar, atualize o atributo `alt`
nas tags `og:image:alt` e `twitter:image:alt` em `docs/index.html`
para descrever a nova imagem com precisão (acessibilidade).
