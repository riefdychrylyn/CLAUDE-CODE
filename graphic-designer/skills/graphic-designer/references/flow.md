# Making images in Google Flow through Chrome

Flow (https://labs.google/fx/tools/flow) is Google's creative tool. It generates and edits still images as well as video. You drive it in the user's own Chrome, where they are already signed in to Google.

Flow's interface changes often. Treat the steps below as intent, and trust what you see on screen over what is written here. Google's current instructions: https://support.google.com/flow/answer/16729550

## Before you start

1. **Get control of Chrome.** In order of preference:
   - Claude in Chrome tools (`mcp__claude-in-chrome__*`). Read the `chrome-browser` skill first if it is listed.
   - Computer use tools, operating the Chrome window on the user's desktop. Read the `computer-use` skill first.
   - A cloud session with neither: ask to attach the user's computer, or use a fallback below.
2. Open Flow in a **new tab**. Leave the user's other tabs alone.
3. If you meet a sign-in page, a plan or payment prompt, a terms dialog, or an age or region block: stop and tell the user. Do not sign in, subscribe, or accept on their behalf.
4. Open or create one Flow project per job, named after the slug, so the images stay together.

## Generate

For each image on the asset list:

1. In the prompt box, switch to **image** creation (not video). Check which image model is selected; prefer the highest-quality one available on the user's plan.
2. Set the **aspect ratio** closest to the slot in the layout, and the number of outputs to 2–4.
3. Enter the prompt (see below) and generate. Wait for the results to finish; take a screenshot to see them.
4. Judge each result against the brief and the references, not against the prompt. Reject anything with the tells in `principles.md`, any lettering, warped hands or objects, and anything where the quiet area for type is in the wrong place.
5. If none works, change the prompt in one specific way and try again. Three rounds per image is a sensible limit; after that, rethink the image rather than rerolling.

Image generation draws on a daily allowance on the user's Google plan. Tell the user before starting a batch that will make more than eight images.

## Edit ("photoshop")

Flow edits existing images by instruction. Use this for retouching generated images and for photos the user supplies.

- Add the image to the project (upload, or pick a generated one), choose the edit option, and describe the change plainly: "remove the cup on the left", "extend the background to the right as plain wall", "make the light warmer, keep everything else".
- For a local change, use the selection tool (lasso or brush) on the area first, then give the instruction.
- To make room for type, extend or outpaint the canvas toward the side where the type will sit.
- One change per edit. Check the result at full size; edits can shift faces, hands and product details. Flow keeps the original and a history, so step back if an edit made things worse.
- Do not alter a real person's face or body beyond ordinary retouching, and never put real people in scenes that did not happen.

## Download and file

1. Open the chosen image and download it at the highest resolution offered (upscale first if Flow offers it and the layout needs it).
2. The file lands in the user's Downloads folder. Move it to `designs/<slug>/assets/` with a plain name: `hero.png`, `texture-paper.png`, `product-01.png`.
3. Record the final prompt next to the asset in `brief.md`.
4. `check.mjs` will tell you if the file is too small for its slot.

If this session cannot reach the Downloads folder (a cloud session), ask the user to drop the file into the chat or the project folder.

## Writing prompts

Write like a photo editor or art director commissioning a picture: subject, setting, composition, light, lens, material, mood. Describe the picture, not the poster.

A working structure:

> [Medium and genre]. [Subject and action]. [Setting]. [Composition: framing, angle, where the empty space is]. [Light]. [Lens / film / print process]. [Palette]. No text, no lettering, no logos, no watermark.

Example for a hero image that takes a headline top-left:

> Editorial food photograph. A single bowl of hand-pulled noodles in chilli oil on a worn steel counter, steam rising. Shot from 45 degrees, bowl in the lower right third, the upper left two-thirds an out-of-focus dark kitchen with no detail. Hard side light from a window on the right, deep shadows. 50mm lens, Kodak Portra 400 grain, slightly underexposed. Palette of charcoal, steel and one red. No text, no lettering, no logos, no watermark.

Rules:

- **Always end with the no-text line.** Every word in the design is set as type later.
- **Say where the empty space is** and what fills it (plain wall, sky, soft shadow), matching the layout.
- **Name real photographic and print language**: lens length, direct flash, overcast daylight, Risograph two-colour, linocut, gouache, cut paper, halftone, 35mm grain. This pulls results away from the smooth default look.
- **Name a palette** taken from the chosen references, in plain colour words.
- Ask for imperfection where it helps: uneven edges, visible grain, natural skin, off-centre framing.
- Describe styles by their qualities. Do not name living artists, brands, characters or real people.
- For a set of images, reuse the same light, lens and palette sentences word for word so they match.
- For textures and backgrounds, ask for a flat, evenly lit, frontal surface with no objects.
- For cut-outs, ask for the subject on a plain, evenly lit, contrasting background, then remove the background (Flow edit, or another tool the session has).

## Fallbacks when Chrome is not available

Say which one you are using; never quietly swap in a placeholder.

1. **Hand over the prompts.** Give the user each prompt with its aspect ratio and file name. They generate in Flow and drop the files into `designs/<slug>/assets/`. Continue the layout meanwhile with a flat colour block in the image's place, clearly labelled in your message as temporary.
2. **Another image tool the session has** (for example an image-generation skill or connector). Ask first, since the user asked for Flow.
3. **Go without.** Many strong designs are type and shape only. If the concept can work that way, propose it.
