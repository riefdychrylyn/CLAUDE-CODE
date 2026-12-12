# The reference library

Taste here comes from looking at work made by people. The library is a folder of that work with an index. Nothing in it is generated, and generated images must never be added to it.

It lives in `./design-library/` in the user's project (override with `--lib <dir>` or the `DESIGN_LIBRARY` environment variable):

```
design-library/
  index.json     one record per reference
  refs/          the image files
```

Each record holds where the image came from, the credit, your tags and note, and measured facts: pixel size, dominant palette with shares, mean lightness and saturation. The measurements are pixel arithmetic, so a palette taken from a reference is the real one.

## Adding work

```
node scripts/library.mjs pinterest <board url> --tags poster,nightlife
node scripts/library.mjs arena <channel url> --tags editorial
node scripts/library.mjs page <any page url> --tags packaging --limit 20
node scripts/library.mjs add <image url or file>... --credit "Paula Scher" --tags poster,type-led
```

- **Pinterest** reads the board's public feed, which carries roughly the latest 25 pins. For a full board, a secret board, or when the feed returns nothing, use Chrome instead: open the board in the user's logged-in Chrome, scroll to load pins, collect the `i.pinimg.com` image addresses from the page (swap the size segment for `736x` or `originals`), and pass them to `library.mjs add` in batches with `--source <board url>`.
- **Are.na** uses the public channel API.
- **page** takes the large images from any ordinary page: a studio case study, Fonts In Use, It's Nice That, a Behance project, a museum collection page. Sites that build their pages with scripts will return little; use Chrome the same way as for Pinterest.
- Images the user drops into the chat or a folder go in with `add <file>`.

Duplicates are skipped by content. Small images are skipped.

## After adding: look and annotate

Adding files is not enough; a reference is useful once you have said what it does.

```
node scripts/library.mjs sheet --tags <new tag>       # Read the PNG
node scripts/library.mjs annotate <id> --tags swiss,type-led,two-colour --credit "..." --note "..."
```

For each reference worth keeping, record:

- **Tags** from a small shared vocabulary, so searches work:
  - kind: `poster`, `social`, `editorial`, `packaging`, `identity`, `menu`, `book`, `signage`
  - lead: `type-led`, `image-led`, `shape-led`
  - layout: `grid`, `asymmetric`, `centred`, `full-bleed`, `collage`, `split`
  - colour: `mono`, `two-colour`, `muted`, `saturated`, `dark`, `light`
  - feel: `swiss`, `brutalist`, `editorial`, `retro`, `luxury`, `playful`, `vernacular`, `japanese`
  - sector: `food`, `nightlife`, `music`, `film`, `retail`, `hospitality`, `tech`, `culture`
- **Note**: one sentence on the move that makes it work, in terms you could reuse. "Headline fills the width, set tight, cropped by the left edge; all detail in one small block bottom-right." Not "bold and modern".
- **Credit** when you know the designer or studio.

Remove what does not earn its place: `library.mjs remove <id>`. A library of sixty strong pieces beats six hundred pins.

## Using it on a job

1. `list --tags` and `sheet --tags` for the brief's kind, sector and feel. Read the sheet.
2. Choose three to five. Open the full image of each (`design-library/refs/<id>.*`) and study it: margins, number of sizes, where the eye lands, how image and type share the space.
3. In `brief.md`, write the id and the single move you are taking from each.
4. Take palette values from `list --json` when a reference's colour is the move.

Borrow structure, proportion, contrast and palette relationships. Do not reproduce a composition, an illustration, or another brand's distinctive look.

## Where to harvest from

Ask the user for their own boards first; their saved pins are the best record of their taste. Good public sources of human-made work:

- Fonts In Use, It's Nice That, Eye magazine, AIGA Eye on Design, The Brand Identity, BP&O, Typeroom
- Are.na channels on posters, editorial design and type specimens
- Letterform Archive, Cooper Hewitt, MoMA and V&A online collections; Swiss poster collections
- Studio sites: Pentagram, Collins, Koto, Order, Experimental Jetset, Spin, North, Made Thought
- Type foundry specimens: Klim, Commercial Type, Grilli Type, Dinamo, Colophon, Pangram Pangram

References are kept for private study. They are other people's copyright; do not publish the library or reuse the images in deliverables.
