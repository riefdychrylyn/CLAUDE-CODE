# Design principles

These come from the working canon of graphic design: Tschichold, Müller-Brockmann, Bringhurst, Vignelli, Rand, Albers, Itten, Hochuli, Lupton. They are rules of thumb that practitioners agree on, with numbers where numbers exist. `check.mjs` measures the ones marked ✓. Break a rule only on purpose, and write down why.

## 1. One idea

A design says one thing. Before placing anything, finish the sentence "This is about ___" in under eight words. Every element either serves that sentence or goes.

- One focal point. If two things compete, one must shrink, move or leave.
- Decide what leads: **type**, **image** or **shape**. The other two support. Designs where all three shout are the commonest failure.
- Rand's test: remove an element. If nothing is lost, it should not have been there.

## 2. Hierarchy

Three levels, no more: what you see from across the room, what you read when you step closer, what you find when you look for it.

- ✓ Scale contrast must be decisive. Headline at least 2.5× body; on posters 6–15× is normal. Timid differences (24 vs 28) read as mistakes.
- Build contrast with one or two of: size, weight, colour, position, space. Using all five at once is noise.
- Squint test: blur your eyes at the render. The order things appear in should match the copy ranking in the brief.
- Position carries weight. Top-left and optical centre (slightly above true centre) are strong; bottom-right is where the eye exits, which suits the call to action.

## 3. Grid and alignment

- Set margins first. They frame everything. Generous margins (6–10% of the short side) signal confidence; tight ones signal a flyer.
- ✓ Use a column grid (the template gives 12) and make every edge land on it. Aim for two or three alignment axes in total. More than four left edges looks scattered.
- Things that are related sit close; things that are not sit apart. The space between groups should be at least twice the space within them.
- Asymmetry is livelier than symmetry. Centred layouts suit ceremony (invitations, certificates, some luxury); elsewhere prefer a strong left edge and let the right rag.
- Leave empty space unequal and intentional. Trapped pockets of leftover space between elements are worse than one large area of nothing.
- Let something break the frame: a crop, a bleed, a headline larger than is comfortable. Tension comes from scale and edges.

## 4. Typography

**Choosing**
- ✓ Two families at most. One is often better: get contrast from weight, width and size inside a single good family.
- Pair by contrast, not by similarity: a grotesque with an old-style serif, a condensed display with a plain text face. Two similar sans serifs look like an error.
- Choose for the brief's tone and era, then check the face has the weights you need and good figures. Avoid whatever is the default of the tool you are in.
- Workhorses on Google Fonts worth knowing: Archivo (wide width range), Inter Tight, Space Grotesk, IBM Plex Sans/Serif/Mono, DM Sans, Manrope, Bricolage Grotesque, Anton, Bebas Neue, Oswald, Barlow Condensed, Fraunces, Newsreader, Playfair Display, Cormorant, Libre Caslon, EB Garamond, Instrument Serif, DM Serif Display, Syne, Unbounded. If the brand has its own face, use that.

**Setting**
- ✓ Type scale from one ratio (1.25, 1.333, 1.5, 1.618). Three to five sizes in a piece.
- ✓ Leading: running text 1.3–1.55; display type 0.85–1.15. The larger the type, the tighter the leading.
- ✓ Measure: 45–75 characters per line for reading; 20–40 for short captions.
- Tracking: tighten large display type slightly (−1 to −3%). ✓ Open up small capitals and all-caps labels (+5 to +12%). Never letterspace lowercase.
- ✓ Set ragged-right unless you can hyphenate. No widows (a single word on the last line). Break headlines by sense, not by width: keep phrases together.
- Use real typographic characters: curly quotes ’ “ ”, en dash for ranges (9–11 pm), × for dimensions, proper fractions. Hang punctuation where it is large.
- Figures: lining figures with caps, old-style in running text, tabular in price lists (`font-variant-numeric`).
- Align type optically, not mathematically. Round and pointed letters (O, A, V) and large caps need to overshoot the margin slightly to look aligned.
- Never: stretched or squashed type, faux bold or italic, outlines plus shadows, text on a curve without reason, centred paragraphs longer than three lines.

## 5. Colour

- Start with one ground, one ink, one accent. A fourth colour needs a job.
- 60 / 30 / 10 is a reasonable starting distribution; the accent is spent once or twice, on the thing that matters.
- Albers: colour is relative. Judge every colour in place, against its neighbours, not as a swatch.
- Build palettes by holding one property steady. Same lightness with different hues feels modern and flat; one hue across lightness feels calm; complements at full strength vibrate and should be separated by a neutral.
- Off-whites and off-blacks (a warm paper, an ink with some blue or brown in it) look printed. Pure #fff and #000 look like a screen default.
- Take palettes from the reference library's measured swatches or from the photograph in the layout, so type and image belong together.
- ✓ Contrast: 4.5:1 for small text, 3:1 for large. Over photographs, find or make a quiet area; do not rely on shadows and strokes to rescue legibility.

## 6. Image

- Crop hard. Decide what the picture is about and cut to it. Faces can lose the top of the head; objects can leave the frame.
- One strong image beats four small ones. If several are needed, vary scale sharply (one large, others small) and align their edges.
- The image and type must be planned together: commission the picture with empty space where the type goes, on the correct side.
- Keep one light, one grade, one grain across every image in a piece.
- Match the perspective of the layout: a flat graphic layout wants frontal, flat-lit images; an atmospheric layout wants depth.

## 7. Texture and finish

Design made by people usually shows material: paper tooth, ink spread, halftone, misregistration, grain, a slightly off-square crop. A little of this, applied consistently, takes the plastic edge off. Use an SVG `feTurbulence` grain or a paper texture at 4–8% opacity over the whole canvas, never as a feature in itself.

## Tells: what makes work look machine-made

Check the render for these and remove them.

- Everything centred, everything the same visual weight
- Purple-to-blue or pink-to-orange gradients as the idea; neon glow on dark
- Glass cards, soft drop shadows and rounded rectangles around every block of text
- Text with outline, shadow and gradient together
- Decoration that fills space: sparkles, blobs, swooshes, floating 3D shapes, emoji
- Images that are over-smooth, symmetrical, centred, with waxy skin, impossible detail or teal-and-orange grading
- Any lettering inside a generated image
- Five typefaces, twelve sizes, seven colours
- Margins that differ on each side for no reason
- Equal spacing between everything, so nothing groups
- Stock metaphors: handshake, lightbulb, rocket, target

## Schools worth knowing

Use these to read references and to name a direction with the user.

- **International (Swiss) style**: grid, grotesque, flush left, objective photography. Müller-Brockmann, Hofmann, Ruder, Vignelli.
- **Modernist poster**: Tschichold's asymmetry, Bauhaus, Cassandre, Rand, Bass, Lustig, Blue Note covers by Reid Miles.
- **Japanese modern**: Ikko Tanaka, Yusaku Kamekura, Kenya Hara, Tadanori Yokoo. Flat colour, geometry, large emptiness, or dense collage.
- **Dutch**: Wim Crouwel's systems, Experimental Jetset, Irma Boom, Karel Martens' overprinting.
- **Expressive type**: Paula Scher, Push Pin, David Carson, Neville Brody, Emigre.
- **Polish and Cuban poster schools**: hand-made, metaphor-led, painterly.
- **Editorial**: Brodovitch, Fleckhaus's Twen, Fred Woodward, current Bloomberg Businessweek and NYT Magazine.
- **Contemporary identity**: Pentagram, Collins, Wolff Olins, Koto, Order, Porto Rocha.
- **Vernacular**: hand-painted signs, Risograph zines, gig posters, packaging, football programmes. Often the right answer for food, nightlife and events.
