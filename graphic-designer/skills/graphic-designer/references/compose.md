# Composing: type and graphics on the canvas

The artwork is one file, `designs/<slug>/design.html`: a fixed-size `.canvas` holding image layers, vector graphics and live type. `render.mjs` turns it into PNG and PDF; `check.mjs` measures it. See `examples/late-set/` in the plugin for a finished piece.

## The template

`new-design.mjs` writes the canvas at the right pixel size with:

- `--u`: 1% of the short side. Size and space everything in multiples of `--u` so the design scales to other formats.
- `--margin`, `--cols` (12), `--gutter`: the grid. `.grid` is a CSS grid inside the margins with 12 columns and 12 rows; place blocks with `grid-column` and `grid-row`.
- `--t0` to `--t4`: a type scale built from one `--ratio`. Change the ratio or the base, not individual sizes. Display type that must fill a width can be sized directly in `--u`.
- `--ground`, `--ink`, `--accent`: the palette.
- `.bleed`: a full-canvas layer for photographs and colour fields, under the grid.

Set these variables first, from the concept. Then place elements.

## Order of work

1. **Typefaces.** Replace the font link with the chosen pair (two families at most, only the weights used, `display=block`). Brand fonts supplied as files: `@font-face` with a relative `url(assets/…)`.
2. **Image layer.** `<img class="bleed" src="assets/hero.png">` or a positioned crop. Always `object-fit: cover`; steer the crop with `object-position`.
3. **The lead element** at full size. Make it bigger than feels safe, then judge.
4. **Second and third level** on the same axes as the lead.
5. **Mandatories**: logo, legal, handles. Small, aligned, on the grid.
6. **Finish**: grain or paper texture, optical nudges, line breaks.

## Type as an element

- Wrap each text block in its own element with a class; the checker reports by element.
- Control line breaks in headlines with `<br>`; use `text-wrap: balance` for short multi-line text and `text-wrap: pretty` for paragraphs.
- Variable fonts give exact weight and width: `font-weight: 650; font-stretch: 80%`.
- `font-variant-numeric: tabular-nums lining-nums` for prices and times; `font-feature-settings` for small caps and alternates.
- Tighten big type (`letter-spacing: -.02em`), open small caps (`letter-spacing: .08em`).
- Pull large type left by a fraction of `--u` so its stem, not its side bearing, sits on the margin.
- Type over a photograph goes on a quiet area planned in the image. If the area is not quiet enough, fix the image or add a flat panel in a palette colour. Avoid gradient scrims and text shadows.
- Text outside the safe area on purpose (a cropped headline) gets `data-check="off"`, with the reason noted in `brief.md`.

## Graphic elements

Draw these as inline SVG inside the canvas so they stay sharp and take palette colours:

- Geometric shapes, cropped circles, bars, frames, arrows, stars, badges
- Patterns: `<pattern>` for stripes, dots, grids, checkerboards
- Halftone and grain: `<filter>` with `feTurbulence` and `feColorMatrix`, laid over the canvas at low opacity with `mix-blend-mode: multiply` or `overlay`
- Simple icons and pictograms, drawn on one stroke weight
- Rules and dividers: plain elements with a height in `--u`
- Duotone or colour-tinted photographs: a colour layer with `mix-blend-mode` over a greyscale image (`filter: grayscale(1) contrast(1.1)`)
- Cut-out collage: `clip-path` on images; slight rotation (1–3°) and a hard, small offset shadow read as paper

Keep to one visual language per piece: all geometric, or all hand-cut, or all photographic.

Logos: use the client's SVG or PNG file as an `<img>`, at the clear space their guidelines ask for. Do not restyle or recolour it unless the guidelines allow.

QR codes: generate from the real URL with a proper tool or ask the user for the file. Never draw one by hand or generate one as an image.

## Checking and looking

```
node scripts/render.mjs designs/<slug>/design.html --scale 1 --out designs/<slug>/preview.png
node scripts/check.mjs  designs/<slug>/design.html
node scripts/render.mjs designs/<slug>/design.html --scale 1 --grid
```

`check.mjs` reports ERRORs (font not loading, text off canvas or clipped, contrast failure, missing, stretched or soft images) and WARNs (margins, tiny type, untracked caps, leading, measure, widows, too many typefaces or sizes, flat hierarchy, too many alignment edges). A clean report means nothing is broken. It does not mean the design is good; that judgement is yours, made by reading the preview.

The checker cannot see: whether the idea is clear, whether the image is any good, collisions between text and shapes that keep enough contrast, bad line breaks, or dullness. Look for these yourself on every render.

## Sizes, versions and export

- Final export: `render.mjs --scale <export scale from the brief> --pdf --out designs/<slug>/<slug>.png`. PNG for screens; PDF keeps type as vectors for print.
- Other formats of the same design: copy the folder (`new-design.mjs <slug>-story --format story`), bring across the `<style>` and markup, then recompose for the new proportions. Do not just scale; a story is a different layout from a square.
- Stories and reels: keep text out of the top 250px and bottom 340px, where the app's interface sits.
- Print: export is RGB at the pixel size shown. If the printer needs bleed, add it to the canvas up front (`--size` with 3 mm extra per side at the same pixel density) and keep type inside the trim margin. Tell the user that CMYK conversion happens at the printer.
