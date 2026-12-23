# Portal stage designer

A 3D planner for the Portal stage. Everything is in metres, and a yellow 1.6 m person stands in the room for scale.

## Open it

| Where | How |
|---|---|
| On claude.ai | Open the artifact |
| On your computer, offline | Download this folder and open `index.html` in Chrome, Edge or Safari |

## Use it

| To | Do this |
|---|---|
| Add something | Pick it under **Add to the stage** |
| Move it | Click it, then drag it. Arrow keys nudge, Page Up and Page Down lift |
| Move it back and forth | Pull the straight arrow on the floor, or press **Back** and **Forward** |
| Turn it | Pull the curved arrow (5° steps, hold Shift for any angle), press **Turn 15°**, or press R. A row turns as one |
| Resize it | Pull a dot, or type the size on the right |
| Check the scale | The drawing on the right shows the item beside the 1.6 m person |
| See it as the audience | **Audience view**: pick Front row, Middle, Back, a side, or the yellow person. Drag to look, arrow keys to walk, **Crowd** fills the room |
| Match left and right | **Mirror copy** |
| Build a block wall | **Row of 4 blocks** adds four 4 × 2.6 m blocks edge to edge. **Whole row** moves all four, **This block only** moves the one you selected |
| Keep a design | **Save file** makes a `.stage.json` file |
| Load a design | **Open file**, or drop the file on the page |

The page also remembers the last design in the browser. Treat the saved file as the real copy.

## Before you order kit

- The starting room (16 × 20 × 5 m) and stage sizes are placeholders. Put in the real venue sizes first
- LED cabinet counts assume 0.5 × 0.5 m cabinets
- It is a layout tool. It does not check weight, rigging, power or fire exits

## Files

- `index.html`: page and styles
- `app.js`: the app
- `vendor/`: three.js r147 and its orbit controls (MIT licence)
