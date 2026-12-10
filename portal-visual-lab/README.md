# PORTAL Visual Lab

A no-code builder for Portal's sound-reactive visuals. You stack layers, tune them with sliders, test them against music, then export one ISF shader that Resolume Wire turns into an Arena source.

```
 BUILD (this tool)                  WIRE                      ARENA (show)
 ┌──────────────────────┐   .fs    ┌──────────────┐  FFGL   ┌─────────────────────────┐
 │ stack layers         │ ───────▶ │ load the ISF │ ──────▶ │ new source in the list  │
 │ tune + pin controls  │          │ export FFGL  │         │ Kick / Energy / Highs   │
 │ preview with audio   │          └──────────────┘         │ linked to audio bands   │
 └──────────────────────┘                                   └─────────────────────────┘
```

---

## Open it

| Option | How |
|---|---|
| **On claude.ai (no API key)** | Open the published artifact while signed in to Claude. The chat runs on your Claude account. Live mic input is blocked there, so use Audio file or Test pulse. Shader exports save as `.fs.txt`: delete the `.txt` before dragging into Wire |
| **One file, offline** | Open `dist/Portal-Visual-Lab.html` in Chrome, Edge or Safari. Works offline from a USB stick on the show machine, with live mic/line input. The chat here needs an API key |
| From source | Open `index.html` with `modules.js`, `isf.js` and `app.js` in the same folder |

- Works on Mac and Windows
- Your current look autosaves in the browser
- To move looks between machines: **Look ▾ → Download look file**, then **Open look file** on the other machine

---

## The screen

```
┌──────────────┬──────────────────────────────┬──────────────────┐
│ LAYERS       │                              │ SELECTED LAYER   │
│  + Add layer │        live preview          │  Look  (sliders) │
│              │                              │  Layer (opacity, │
│ SOUND        │                              │    reactivity)   │
│  Manual/Test │                              │  Transform (zoom,│
│  Mic/File    │                              │    kaleidoscope) │
│  meters      ├──────────────────────────────┤                  │
│ MASTER       │ output size · preview res    │  R = pin to      │
│              │                              │      Resolume    │
└──────────────┴──────────────────────────────┴──────────────────┘
```

- **Layers**: the top of the list draws on top. Each layer has a blend mode (Normal, Add, Screen, Multiply, Lighten, Difference). The limit is 8 layers
- **R pin**: a pinned control stays live in Resolume. Unpinned controls are baked into the export, which keeps Arena's panel short
- **Double-click** any slider or colour to reset it
- **Space** fires a test kick

---

## Create with Claude

The **Create with Claude** tab on the right is a chat. Describe a visual in plain words, add reference images, and Claude builds it in the preview. When the built-in blocks can't make what you describe, Claude writes a new block for it.

```
 you: "neon rain falling down the screens, heavier on every kick"  + reference image
   │
   ▼
 Claude ── builds the look (layers, colours, motion, sound reactions)
   │      └─ writes a new block if none of the built-ins fit
   ▼
 preview updates ── Undo if you don't like it
   │
   ▼
 you: "slower, more white streaks, pin the speed for me"  … keep refining
```

| Thing | How |
|---|---|
| On claude.ai | Nothing to set up. Claude asks once to allow access, and usage counts against your Claude plan |
| In the offline file | Click **API key** and paste a key from the Claude Console (platform.claude.com). Usage is billed to that Console account, separately from a Claude subscription. The key is stored only in that browser |
| Reference images | **+ Image**, paste with Ctrl/Cmd+V, or drag images onto the chat. Up to 6 per message |
| Let Claude see the result | Leave **Show Claude the preview** on. Claude gets a frame of the current preview with each message |
| Undo a change | **Undo** on the "Applied to the preview" line |
| Mix chat and sliders | Tweak sliders by hand at any point. Claude sees your current look with every message and builds on it |
| Start over | **New chat** clears the conversation (the look stays) |
| Stop a reply | Press **Stop** while Claude is working |

- Blocks Claude writes show up in **+ Add layer** as "Made with Claude", and they're saved inside the look and its `.json` file
- Every change is compiled before it reaches the preview. If a shader fails, the error goes back to Claude automatically to fix (up to 3 tries) and your look stays unchanged
- The chat needs internet. Everything else in the tool works offline
- Prompts that work well say what it looks like, how it moves, how it reacts to the music, and where it plays (spine, towers, lower wall, canopy)

---

## Animate your own images

| Thing | How |
|---|---|
| Load an image | **Images** on the left (4 slots), or attach it in the chat. Attached images land in a free slot automatically |
| Show it | Add an **Image** layer and pick the slot. If the corners share one colour, the background is removed automatically (tune **Removal Range** / **Edge Softness**) |
| Animate it | Image layer controls: sway / liquid warp, breathing, kick punch, iridescent sheen, glow, brightness, saturation |
| Other treatments | Ask Claude: dissolve into dots, pixel sort, slit-scan, ripples, echo copies, edge glow, halftone. It writes a block that reads your picture |
| Rights | Only use images you have the rights to show. Licensed characters need the owner's permission for a ticketed show |

**Getting image looks into Arena**
- **Record video** (top bar) records the preview at full output size as MP4 (or WebM in some browsers). Convert it to DXV with Resolume Alley for smooth playback. This is the reliable route
- **Export for Wire** also works: the shader gets an *Image* input per slot used, and the picture must be loaded into it in Wire. Not yet tested in Wire

---

## Building blocks

| Block | Use it for | Reacts to |
|---|---|---|
| Tunnel Lines | Red and white lines rushing to the spine | Kick flashes lines; Energy brightens |
| Laser Fan | Beams sweeping from a point | Kick widens and brightens beams |
| Grid Glitch | Cold grayscale wireframe that fractures | Kick adds glitch; Highs adds grain |
| Portal Mark | Gold ring and doorway. **Door / signal / threshold only** | Kick pulses it; White Out for the threshold drop |
| Spark Burst | White radial explosion | Loops on its own, or set Fire On Kick |
| Embers | Warm rising embers, the post-drop world | Kick flares them; Highs adds flicker |
| Colour Wash | Canopy texture. Story Cue runs cool → red → gold/white → warm gold | Energy makes it breathe |
| Gradient | Background colour | Energy, lightly |
| Pulse Rings | Expanding circles or polygons | Kick thickens rings |
| Light Bars | Moving bars and strobing for the LED walls | Highs adds flicker |
| CRT Static | Stacked screens of static | Kick tears the picture |
| Smoke Tendrils | Smoky monochrome drift | Energy, Kick |

**Sound Reactivity** on each layer scales how much it responds: 0 = static, 1 = normal, 2 = double.

### Starting points (Load a look…)

| Look | Layers |
|---|---|
| Beat 1 · Lost in the dark | Cool wash + smoke + faint CRT |
| Beat 2 · A signal cracks through | Grid glitch + tunnel + small gold mark |
| Beat 3 · The Portal assembles | Heavy glitch + fast tunnel + lasers + pulsing mark |
| Beat 4 · The threshold | Gold/white wash + spark burst + mark whiting out |
| Beat 5 · The world of happiness | Warm gradient + embers + soft rings |
| Laser tunnel (red/black) | Tunnel + two laser fans |
| Canopy cues | Wash only, with Story Cue pinned |

Ready-exported versions of each are in `examples/`.

---

## Getting it into Resolume

1. Click **Export for Wire (.fs)**
2. In **Wire**, open the `.fs` file (drag it into a patch) and connect it to the output
3. Export the patch from Wire as an **FFGL plugin** and install it where Arena loads plugins
4. In **Arena**, the look appears as a source. Each export always carries three inputs:

| Input | Link it to | What it drives |
|---|---|---|
| **Kick** | Audio analysis, **bass** band | Hits, flashes, bursts |
| **Energy** | Audio analysis, **overall level** | Overall brightness and motion |
| **Highs** | Audio analysis, **treble** band | Flicker, grain, sparkle |

5. Your pinned controls (R) appear under those three, ready for MIDI mapping or manual cueing

> Menu names in Wire and Arena can vary between versions. If a step doesn't match what you see, follow the equivalent option in your version.

---

## Tips

- **Don't link Speed sliders to audio.** Speed scales time, so changing it jumps the motion. Link Kick, Energy and Highs instead, as designed
- Pin only what you'll actually touch live. Fewer controls make a faster, cleaner Arena panel
- Test with **Mic / line in** using a loopback or line feed from the DJ mixer. That's closest to how Arena hears the room
- Use **Half res** preview on a laptop. Export resolution doesn't matter: the shader renders at whatever size Arena gives it
- **Save still (PNG)** renders the current frame at full output size, which is useful for slides and mock-ups

---

## Files

| File | What it is |
|---|---|
| `dist/Portal-Visual-Lab.html` | The tool, bundled into one offline file |
| `index.html`, `app.js` | UI, audio input, preview |
| `chat.js` | Create with Claude: chat, images, applying Claude's changes |
| `vendor/anthropic-sdk.js` | The official Anthropic SDK, bundled for the browser (`sdk-entry.js`) |
| `modules.js` | Building blocks and starting looks (GLSL) |
| `isf.js` | Turns a look into an ISF shader; preview renderer |
| `build.mjs` | `npm install && npm run build` rebuilds the SDK bundle and the single-file version |
| `examples/*.fs` | Exported starting looks |
