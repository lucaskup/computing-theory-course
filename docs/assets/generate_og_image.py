"""Generate the 1200x630 social preview (og-image) for the course site.

Visual style mirrors docs/index.html (Dracula palette, Segoe UI), with a
finite-automaton motif and PUCRS branding. Run from repo root:

    python docs/assets/generate_og_image.py

Output: docs/assets/og-image.png
"""

from __future__ import annotations

import math
import os
from PIL import Image, ImageDraw, ImageFont

# ── Dracula palette (must match docs/style.css) ────────────────────────────
BG = (40, 42, 54)          # #282a36
SURFACE = (33, 34, 44)     # #21222c
CARD = (45, 47, 63)        # #2d2f3f
LINE = (68, 71, 90)        # #44475a
FG = (248, 248, 242)       # #f8f8f2
COMMENT = (98, 114, 164)   # #6272a4
CYAN = (139, 233, 253)     # #8be9fd
GREEN = (80, 250, 123)     # #50fa7b
ORANGE = (255, 184, 108)   # #ffb86c
PURPLE = (189, 147, 249)   # #bd93f9

W, H = 1200, 630

FONTS = "C:/Windows/Fonts"


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def text_size(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont):
    bbox = draw.textbbox((0, 0), text, font=fnt)
    return bbox[2] - bbox[0], bbox[3] - bbox[1]


def draw_grid(img: Image.Image) -> None:
    """Subtle grid lines, evoking the pattern of automaton transition tables."""
    draw = ImageDraw.Draw(img, "RGBA")
    step = 40
    for x in range(0, W, step):
        draw.line([(x, 0), (x, H)], fill=(68, 71, 90, 40), width=1)
    for y in range(0, H, step):
        draw.line([(0, y), (W, y)], fill=(68, 71, 90, 40), width=1)


def draw_automaton(img: Image.Image) -> None:
    """Three-state DFA, decorative, top-right region."""
    draw = ImageDraw.Draw(img, "RGBA")

    cx0, cy0 = 940, 170
    spacing_x = 110
    radius = 36

    states = [
        (cx0, cy0, "q0"),
        (cx0 + spacing_x, cy0, "q1"),
        (cx0 + 2 * spacing_x, cy0, "q2"),
    ]

    # Faint connector line behind nodes for visual cohesion.
    draw.line(
        [(states[0][0] + radius, cy0), (states[-1][0] - radius, cy0)],
        fill=(68, 71, 90, 0),
        width=0,
    )

    # Arrows between consecutive states.
    arrow_color = COMMENT
    for (x1, y1, _), (x2, y2, _) in zip(states, states[1:]):
        start = (x1 + radius + 2, y1)
        end = (x2 - radius - 2, y2)
        draw.line([start, end], fill=arrow_color, width=2)
        # arrowhead
        ah = 7
        draw.polygon(
            [
                (end[0], end[1]),
                (end[0] - ah, end[1] - ah // 2 - 2),
                (end[0] - ah, end[1] + ah // 2 + 2),
            ],
            fill=arrow_color,
        )

    # Initial-state arrow into q0.
    start_in = (states[0][0] - radius - 24, states[0][1])
    end_in = (states[0][0] - radius - 2, states[0][1])
    draw.line([start_in, end_in], fill=arrow_color, width=2)
    draw.polygon(
        [
            (end_in[0], end_in[1]),
            (end_in[0] - 7, end_in[1] - 5),
            (end_in[0] - 7, end_in[1] + 5),
        ],
        fill=arrow_color,
    )

    # Self-loop on q2 (accepting).
    qx, qy, _ = states[-1]
    bbox_loop = (qx - 14, qy - radius - 30, qx + 14, qy - radius + 4)
    draw.arc(bbox_loop, start=200, end=-20, fill=arrow_color, width=2)
    # loop arrowhead
    arrow_x = qx + 10
    arrow_y = qy - radius - 1
    draw.polygon(
        [
            (arrow_x, arrow_y),
            (arrow_x - 6, arrow_y - 6),
            (arrow_x + 2, arrow_y - 8),
        ],
        fill=arrow_color,
    )

    # State circles (q2 double for accepting). Subscripts via Unicode.
    SUB = {"0": "₀", "1": "₁", "2": "₂"}
    state_label_font = font("segoeuib.ttf", 26)
    for i, (x, y, label) in enumerate(states):
        is_accepting = i == len(states) - 1
        if is_accepting:
            draw.ellipse(
                (x - radius - 6, y - radius - 6, x + radius + 6, y + radius + 6),
                outline=PURPLE,
                width=2,
            )
        outline_color = PURPLE if i == 0 else CYAN if not is_accepting else GREEN
        draw.ellipse(
            (x - radius, y - radius, x + radius, y + radius),
            fill=CARD,
            outline=outline_color,
            width=3,
        )
        rendered = "q" + SUB.get(label[1:], label[1:])
        rw, rh = text_size(draw, rendered, state_label_font)
        bbox = draw.textbbox((0, 0), rendered, font=state_label_font)
        # Use bbox top to compensate for ascender padding when centring.
        draw.text(
            (x - rw // 2, y - rh // 2 - bbox[1] // 2 - 2),
            rendered,
            font=state_label_font,
            fill=FG,
        )

    # Transition labels.
    label_font = font("segoeui.ttf", 16)
    for (x1, y1, _), (x2, _, _), sym in zip(states, states[1:], ["a", "b"]):
        mx = (x1 + x2) // 2
        sw, _ = text_size(draw, sym, label_font)
        draw.text((mx - sw // 2, y1 - radius - 22), sym, font=label_font, fill=ORANGE)


def draw_tape(img: Image.Image) -> None:
    """Turing-machine-style tape, decorative, lower-left region."""
    draw = ImageDraw.Draw(img, "RGBA")

    cell_w, cell_h = 46, 46
    tape_y = 470
    tape_x_start = 80
    cells = ["1", "0", "1", "1", "0", "1", "_", "_"]
    head_index = 3

    cell_font = font("segoeuib.ttf", 22)
    for i, sym in enumerate(cells):
        x0 = tape_x_start + i * cell_w
        y0 = tape_y
        is_head = i == head_index
        fill = CARD if not is_head else (60, 62, 80)
        outline = LINE if not is_head else PURPLE
        outline_w = 1 if not is_head else 3
        draw.rectangle((x0, y0, x0 + cell_w, y0 + cell_h), fill=fill, outline=outline, width=outline_w)
        if sym == "_":
            txt = ""
        else:
            txt = sym
        if txt:
            sw, sh = text_size(draw, txt, cell_font)
            draw.text((x0 + (cell_w - sw) / 2 - 1, y0 + (cell_h - sh) / 2 - 4), txt, font=cell_font, fill=FG)

    # Read/write head triangle pointing up at tape head.
    hx = tape_x_start + head_index * cell_w + cell_w // 2
    hy = tape_y + cell_h + 4
    draw.polygon(
        [
            (hx, hy),
            (hx - 10, hy + 14),
            (hx + 10, hy + 14),
        ],
        fill=PURPLE,
    )
    head_font = font("segoeuib.ttf", 13)
    htxt = "head"
    hw, _ = text_size(draw, htxt, head_font)
    draw.text((hx - hw // 2, hy + 18), htxt, font=head_font, fill=COMMENT)


def draw_accent(img: Image.Image) -> None:
    """Left-side purple accent bar, mirroring .lecture-card border-left."""
    draw = ImageDraw.Draw(img)
    draw.rectangle((0, 0, 8, H), fill=PURPLE)


def draw_corner_marks(img: Image.Image) -> None:
    """Sigma symbol top-left, signalling alphabet of formal languages."""
    draw = ImageDraw.Draw(img)
    sigma_font = font("segoeuib.ttf", 36)
    # The Σ is the favicon's symbol; place it as a brand mark top-left.
    sigma_color = PURPLE
    draw.text((42, 36), "Σ", font=sigma_font, fill=sigma_color)
    label_font = font("segoeuib.ttf", 14)
    draw.text(
        (84, 50),
        "TEORIA DA COMPUTAÇÃO",
        font=label_font,
        fill=COMMENT,
    )


def main() -> None:
    img = Image.new("RGB", (W, H), BG)
    draw_grid(img)
    draw_accent(img)
    draw_automaton(img)
    draw_tape(img)
    draw_corner_marks(img)

    draw = ImageDraw.Draw(img)

    # Title — two lines, large bold.
    title_font = font("segoeuib.ttf", 92)
    line1 = "Teoria da"
    line2 = "Computação"
    l1_w, l1_h = text_size(draw, line1, title_font)
    l2_w, l2_h = text_size(draw, line2, title_font)

    title_x = 80
    title_y = 200
    draw.text((title_x, title_y), line1, font=title_font, fill=FG)
    draw.text((title_x, title_y + l1_h + 6), line2, font=title_font, fill=PURPLE)

    # Subtitle — smaller, orange, uppercase letter-spacing.
    subtitle_font = font("segoeuib.ttf", 22)
    subtitle = "CURSO DE GRADUAÇÃO  ·  PUCRS"
    draw.text((title_x + 4, title_y - 38), subtitle, font=subtitle_font, fill=ORANGE)

    # Author and institute, bottom-left of title block.
    author_font = font("segoeui.ttf", 22)
    author_y = title_y + l1_h + l2_h + 30
    draw.text(
        (title_x + 4, author_y),
        "Prof. Dr. Lucas S. Kupssinskü",
        font=author_font,
        fill=FG,
    )
    inst_font = font("segoeui.ttf", 18)
    draw.text(
        (title_x + 4, author_y + 32),
        "Escola Politécnica  ·  PUCRS",
        font=inst_font,
        fill=COMMENT,
    )

    # Footer URL (lower-right).
    url_font = font("segoeuib.ttf", 16)
    url_text = "lucaskup.github.io/computing-theory-course"
    uw, uh = text_size(draw, url_text, url_font)
    draw.text((W - uw - 40, H - uh - 32), url_text, font=url_font, fill=CYAN)

    out_path = os.path.join(os.path.dirname(__file__), "og-image.png")
    img.save(out_path, "PNG", optimize=True)
    print(f"wrote {out_path}  ({img.size[0]}x{img.size[1]})")


if __name__ == "__main__":
    main()
