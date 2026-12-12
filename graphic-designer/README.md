# Graphic designer

A Claude plugin that works as a graphic designer, from brief to finished artwork.

1. **Reads the brief.** Turns whatever arrives into a one-page brief: the job, audience, single message, ranked copy, mandatories. Asks only what blocks the work.
2. **Has taste from human work.** Keeps a reference library pulled from your Pinterest boards, Are.na channels and any web page. Each reference is measured (palette, lightness, saturation) and annotated with the move that makes it work. Design decisions are tied to those references and to a written set of principles from the design canon, with a checker that measures the result.
3. **Uses Google Flow in your Chrome** to generate and retouch photographs, illustration and textures, signed in as you.
4. **Makes the graphics and the type itself.** Shapes, patterns and icons are drawn as vector. Every word is set as real type, never generated inside an image. Output is PNG and PDF.

If the Impeccable design skill is installed, the designer also loads it at the taste and critique stages. Its colour strategy, dark-or-light scene test, category-reflex check and anti-pattern bans are adapted into `principles.md` for print and social work, so they apply either way.

See `examples/late-set/` for a finished job folder.

## Install

In Claude Code or the Claude desktop app:

```
/plugin marketplace add riefdychrylyn/claude-code
/plugin install graphic-designer@rifdi-tools
```

Then, once, in `graphic-designer/skills/graphic-designer/scripts/`: `npm install`. The scripts use the Chrome already on your computer; nothing else is downloaded. Node 18 or later.

For the Flow step, Claude needs to control Chrome: use the Claude desktop app with the Claude in Chrome extension, signed in to Google in that browser.

## Use

Give Claude a brief:

> Design an Instagram post for our Friday jazz night. Copy: "Late Set / Four players, two sets, no setlist / Fridays, doors 9.30 pm". Use my nightlife references.

Build the library:

> Add this Pinterest board to the design library: https://www.pinterest.com/…/posters/

## What is in the box

```
skills/graphic-designer/
  SKILL.md                 the six stages: brief, taste, concept, assets, compose, deliver
  references/
    brief.md               reading a brief
    principles.md          hierarchy, grid, type, colour, image; what looks machine-made
    library.md             harvesting and using references
    flow.md                driving Google Flow in Chrome; writing image prompts
    compose.md             building the layout; graphic elements; export
  scripts/
    new-design.mjs         start a job at a named format (13 presets) or any size
    library.mjs            add from Pinterest / Are.na / any page / files; list; contact sheet
    render.mjs             design.html to PNG and PDF at exact size
    check.mjs              measures contrast, type scale, margins, leading, measure, widows,
                           font loading, image resolution and distortion
  templates/design.html    canvas with grid, type scale and palette variables
```

## Limits

- Flow's interface changes; the Flow guide describes intent and tells Claude to follow what is on screen. Flow use counts against your Google plan's daily image allowance.
- The Pinterest feed carries about the latest 25 pins per board. Larger or secret boards are collected through Chrome.
- Export is RGB. Print jobs need CMYK conversion and bleed handled with the printer.
- The checker finds what is broken. Whether a design is good is still a judgement.
