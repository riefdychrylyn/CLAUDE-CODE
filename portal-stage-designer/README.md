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
| Move it in steps | **Left**, **Right**, **Up**, **Down**, **Back** and **Forward**. Set the step under **Each press**. Or pull the straight arrows in the view |
| Turn it | Pull the curved arrow (5° steps, hold Shift for any angle), press **Turn left** or **Turn right**, or press R |
| Move or turn several at once | Shift-click each item, or press **Select several** and click them. Drag any one and they all move. **As one group** turns them round their shared middle, **Each on its spot** turns each in place |
| Resize it | Pull a dot, or type the size on the right |
| Resize several at once | Select them, then pull the **Resize** arrow, press **Bigger** or **Smaller**, or type one width, height or depth for all. The 1.6 m person never changes size |
| Check the scale | The drawing on the right shows the item beside the 1.6 m person |
| See it as the audience | **Audience view**: pick Front row, Middle, Back, a side, or the yellow person (the one you have selected, so the VJ or DJ works too). Drag to look, arrow keys to walk, **Crowd** fills the room |
| Match left and right | **Mirror copy** |
| Build a block wall | **Row of 4 blocks** adds four 4 × 2.6 m blocks edge to edge. Pick **1**, **2**, **3** or **4** to move and turn one block, or **Whole row** for all of them |
| Start from the cardboard stage | **New**, then **Cardboard stage**: four 4 × 2.6 m walls of boxes on a 0.8 m deck, one projector each. The DJ stands inside the wall, with boxes in front to 1 m and nothing projected behind |
| Start in the Evolve Arts dance studio | **New**, then **Evolve Arts studio**: a 4.9 × 10.5 m room with a 4 m ceiling, its two exit doors, mirrors, cabinets and window ledge. Sizes are estimated from photos, taking each exit door as 0.9 × 2.1 m, so measure on site before building |
| Start in the Caliente Mega Room | **New**, then **Caliente Mega Room**: an L-shaped 14 × 11 m room with a 2.7 m ceiling, made of two joined rooms. Sizes are the listing's own. Doors, mirrors and windows are placed from photos, so check which corner the L cuts out on site |
| Start in PORT37 | **New**, then **PORT37**: 15.2 × 9.0 m with a 5.5 m ceiling, from the venue's own technical brief and as-built floor plan. Includes the 7 m LED wall, the mezzanine (2.4 m clear underneath), both staircases, the foyer and the 2.2 × 2.2 m container door. Fixture heights are read from photos, and the hanging rails (about 4 m) and folding arms (lowest about 3.3 m) are measured across several of them to within about 10 cm |
| See the curved stage in PORT37 | **New**, then **Curved stage in PORT37**: a quarter circle of cardboard with the DJ in the middle. Black boxes that are never lit run up to 1.65 m, so guests can stand against the stage, and lit cardboard runs from there to 3.85 m, just under the hanging rails. The DJ stands at 1.1 m. The VJ stands on the floor in a 1 × 1 m tower that carries both projectors, so nobody goes on the mezzanine. Assumes one projector covers a whole 4 × 2.6 m block from 6.3 m |
| See the shack and screen in PORT37 | **New**, then **Shack and screen in PORT37**: the set from the photo mock-up, measured off it to within about 10 cm. A 4.05 m wide shack, 1.92 m high, with a 3.9 × 1.67 m framed screen above it, graffiti boards behind the mezzanine rail and netting. One projector stands square on to the screen, 6.3 m away |
| See PORT37 as it looks in the photos | **Photo look**, next to **Show lighting**, in any PORT37 design. The venue's photos and the set mock-up are wrapped onto the walls, floor, ceiling, mezzanines and set, and the 3D view starts on the floor so you can turn the camera around the room. It is on from the start in **Shack and screen in PORT37**. Surfaces no photo shows are filled with a plain matching colour. Plan, front and side views stay plain, and so does a room whose size you change |
| Add painted scenery | **Painted scenery** under **Add to the stage**, then pick a **Look**: painted concrete, rusty metal sheets, graffiti boards, a weathered frame or netting. **Pattern no.** gives a different version |
| Curve a cardboard wall or deck | Select it, then set **Curve towards guests**. The width is measured along the front face, and the projected picture bends to follow it |
| Cut an opening for a DJ | Select a cardboard wall and set **Opening width**, how far **right of middle** it sits, and the height it **starts at** |
| Turn plain blocks into cardboard | Select them, press **Make it cardboard**. **Depth range** sets how far box fronts differ, **Arrangement no.** reshuffles the boxes |
| See the projection | **Show lighting**, then **Tunnel** or **Test grid**. Box edges, the DJ and the booth cast true shadows |
| Order the boxes | **Kit list** counts every box by size |
| Keep a design | **Save file** makes a `.stage.json` file |
| Load a design | **Open file**, or drop the file on the page |

The page also remembers the last design in the browser. Treat the saved file as the real copy.

## Before you order kit

- The starting room (16 × 20 × 5 m) and stage sizes are placeholders. Put in the real venue sizes first
- LED cabinet counts assume 0.5 × 0.5 m cabinets
- Cardboard burns. Ask the venue about flame-retardant treatment before ordering boxes
- The projected picture shows position and shadows, not real brightness. Test one wall with the real projector
- It is a layout tool. It does not check weight, rigging, power or fire exits

## Files

- `index.html`: page and styles
- `app.js`: the app
- `vendor/`: three.js r147 and its orbit controls (MIT licence)
- `skins/port37.js`: the PORT37 photo textures, baked from the venue's photos and the mock-up
