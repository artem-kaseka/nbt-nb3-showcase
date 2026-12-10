# UNFLATTEN — Complete Nano Banana 3 Prompts & Route Log

Every asset in `public/assets/` (`62/62` files, `0` placeholders remaining), documenting the exact Nano Banana 3 prompt, reference inputs, NB3 feature demonstrated, and route (`native` vs `prompted` vs `local`).

---

## Shared Art Direction Anchor
> Crisp sunlit architectural miniature diorama of The Folded City, crafted from matte cotton paper stock, painted birch wood, glossy porcelain-enameled tin signs, and varnished aluminum soda cans, shot on a 50mm tilt-shift medium-format lens in bright clear morning daylight from upper-left with crisp natural shadows and warm bounce light, bold Risograph and Bauhaus palette of warm paper cream (#F6F1E4), cobalt blue (#1B4DFF), sunlit marigold (#FFB81C), deep press ink (#14151A), and hot vermilion (#FF3B2F), razor-sharp tactile material micro-texture, zero bright green plants, zero CGI gloss, zero dark neon.

## Tool Capabilities Used
- Antigravity built-in `image-generator` (`generate_image` / Nano Banana 3) exposing `Prompt`, `ImageName`, `AspectRatio` (`1:1`, `3:4`, `16:9`), and `ImagePaths` (multi-reference & chained editing).
- Because native RGBA alpha toggle and layered SVG export are not exposed directly on the Antigravity `generate_image` wrapper:
  - Transparent RGBA layers (`layer-2`, `layer-3`, `layer-5`, `card-frame`, `icons/*`) used prompted `#00FF00` chroma-green (and `#FF00FF` chroma-magenta for the `#00C2A8` turquoise `icon-swatch`) followed by green-excess matte + 1px choke + 3px edge despill + RGB bleed in `scripts/asset-pipeline.mjs`.
  - Dense perception maps (`seg.png`, `depth.webp`, `normal.webp`) used pixel-locked edit prompts referencing `art/raw/hero-master.jpg`, with `normal.webp` calibrated via `-channel R -negate +channel` for globally consistent `+X` right polarity.
  - Act 4 sign restyling and translations used genuine multi-turn pixel-locked NB3 raster edits + local pixel-diff masks (`edits/masks/edit-{1..6}-mask.png`).

---

## Asset Generation Catalog

### Phase 1: Character Anchor & Hero Master
1. **`character/moji-sheet.webp`** (`native`, 16:9) — Four orthographic studio turnaround views (front, 3/4, side, back) of Moji the cobalt sculpted-ceramic gecko courier (`#1B4DFF`), sky belly (`#6BA8FF`), marigold amber eyes (`#FFB81C`), coral toe-pads (`#FF3B2F`), porcelain `'M'` satchel (`#FAF7F0`) with peeking marigold festival ticket, and brass-caged amber seed-lantern (`#FFAA1D`) on pale cotton paper.
2. **`hero/hero.webp` & `relight/day.webp`** (`native`, ref: `moji-sheet.jpg`, 16:9) — Master sunlit Folded City architectural miniature diorama with tall uncluttered upper-36% paper sky pocket, two origami clouds, distant folded rooftops, left Risograph poster wall, right-center `SOLAR SODA` kiosk & striped awning, 7 cleanly separated foreground liftable props (`moji`, `postbox`, `ticket-crate`, `soda-can`, `paper-pinwheel`, `delivery-bike`, `enamel-sign`), and near-lens bunting + perforated ticket curb corners.

### Phase 2: Inpainted Hole-Fill & 5-Layer Decomposition
3. **`cutouts/hole-fill.webp`** (`native`, ref: `hero-master.jpg`, 16:9) — Multi-object removal & inpainting of all 7 foreground props, seamlessly reconstructing hidden wooden kiosk interior, bare sunlit paper steps, distant red-roofed house behind Moji, left wall, and cream sky.
4. **`layers/layer-1.png`** (`prompted`, ref: `hero-master.jpg`, 16:9) — Full-canvas warm cotton-paper sky backdrop with only the two origami clouds preserved in exact pixel position and all foreground/horizon architecture removed.
5. **`layers/layer-2.png`** (`prompted` + local `#00FF00` green-excess key, ref: `hole-fill.jpg`, 16:9) — Distant mid-horizon folded-paper cityscape with occluded middle/left rooftop stretches filled in by NB3 on flat `#00FF00`.
6. **`layers/layer-3.png`** (`prompted` + local `#00FF00` green-excess key, ref: `hole-fill.jpg`, 16:9) — Left Risograph poster wall (bunting removed & wall inpainted), sunlit stepped paper terrace (bottom ticket curbs removed & steps extended), and empty wooden kiosk + striped awning on flat `#00FF00`.
7. **`layers/layer-4.png`** (`local`, composite of 7 `seg.png`-extracted cutouts from `hero.webp`, 16:9) — All 7 hero foreground props with sub-pixel alignment to `hero.webp` and Act 2 cutouts.
8. **`layers/layer-5.png`** (`prompted` + local `#00FF00` green-excess key, ref: `hero-master.jpg`, 16:9) — Close-up upper bunting triangles/string and bottom-left/right perforated festival ticket curbs on flat `#00FF00`.

### Phase 3: Perception Maps & Extracted Cutouts
9. **`perception/seg.png`** (`prompted` + local flat-RGB snap, ref: `hero-master.jpg`, 16:9) — Exact pixel-aligned flat-color instance segmentation mask on pure `#000000` for all 7 interactive objects (`moji`, `postbox`, `ticket-crate`, `soda-can`, `paper-pinwheel`, `delivery-bike`, `enamel-sign`).
10. **`cutouts/{moji,postbox,ticket-crate,soda-can,paper-pinwheel,delivery-bike,enamel-sign}.png`** (`local`, extracted via `asset-pipeline.mjs extract-cutouts` from `hero.webp` + `seg.png`) — 7 tight-cropped defringed RGBA PNGs with exact `bbox`/`normBbox` recorded in `perception/seg.json`.
11. **`perception/depth.webp`** (`prompted`, ref: `hero-master.jpg`, 16:9 lossless Gray WebP) — Monocular metric depth map (white `#F5F5F5` near ticket curbs/bunting to `#0C0C0C` sky, smooth 3D gradients across Moji and curved soda can).
12. **`perception/normal.webp`** (`prompted` + local R-channel calibration, ref: `hero-master.jpg`, 16:9 lossless RGB WebP) — Tangent-space surface normal map aligned 1:1 with `hero.webp`.

### Phase 4: Act 3 Relight Master Plates (NANO BANANA MAXIMUM)
13. **`relight/golden.webp`** (`native`, ref: `hero-master.jpg`, 16:9) — Pixel-locked late-afternoon golden-hour relight edit with low raking amber sunlight from left, peach-gold sky wash, golden rim light on Moji & soda can, and elongated warm shadows.
14. **`relight/dusk.webp`** (`native`, ref: `hero-master.jpg`, 16:9) — Pixel-locked blue-hour twilight dusk relight edit with deep indigo-cobalt sky, warm tungsten interior kiosk glow, glowing amber seed-lantern casting light on Moji's satchel & step, and lit distant miniature house windows.

### Phase 5: Act 4 Surgical Multi-Turn Edit Chain & Translations
15. **`edits/edit-0.webp`** (`native`, ref: `hero-master.jpg`, 16:9) — Macro punch-in on the birch kiosk counter with glossy cobalt `'PRINT & FIZZ'` enamel sign, marigold `'SOLAR SODA'` curved aluminum can, ticket stack, and pinwheel cup.
16. **`edits/edit-1.webp`** (`native`, ref: `edit-0.jpg`, 16:9) — Surgical exact-hex recolor of ONLY the metallic soda can body to Bauhaus turquoise `#00C2A8` (`97.5%` pixels untouched).
17. **`edits/edit-2.webp` + `text/sign-en.webp`** (`native`, ref: `edit-1.jpg`, 16:9) — Surgical text swap & geometric Bauhaus font restyle of ONLY the enamel sign lettering to `'UNFLATTEN'` (`97.2%` pixels untouched).
18. **`edits/edit-3.webp` + `text/sign-uk.webp`** (`native`, ref: `edit-2.jpg`, 16:9) — Surgical in-image translation of ONLY the enamel sign lettering to Ukrainian Cyrillic `'РОЗГОРНУТИ'` (`97.0%` pixels untouched).
19. **`edits/edit-4.webp` + `text/sign-ja.webp`** (`native`, ref: `edit-3.jpg`, 16:9) — Surgical in-image translation of ONLY the enamel sign lettering to Japanese Katakana `'アンフラット'` (`96.6%` pixels untouched).
20. **`edits/edit-5.webp` + `text/can-label.webp`** (`native`, ref: `edit-4.jpg`, 16:9) — Surgical curved-surface wraparound band in vermilion `#FF3B2F` & cream reading `'EDITION 03'` mapped around the cylindrical turquoise can with specular gloss & condensation (`97.2%` pixels untouched).
21. **`edits/edit-6.webp`** (`native`, ref: `edit-5.jpg`, 16:9) — Full-scene pixel-locked golden twilight rain & warm interior kiosk-lamp relight with wet counter reflections & raindrops (`1.3%` untouched / `98.7%` relit).
22. **`text/sign-es.webp`** (`native`, ref: `edit-2.jpg`, 16:9 cropped `1200x480`) — Surgical in-image translation of the cobalt enamel sign to Spanish `'DESPLEGAR'`.
23. **`edits/masks/edit-{1..6}-mask.png`** (`local`, computed via `asset-pipeline.mjs diff-mask`) — Cleaned morphological pixel-diff masks for all 6 chained edit transitions.

### Phase 6: Act 5 Moji Silhouette-Locked Match-Cuts & Collector Cards
24. **`character/moji-1.webp`** (`native`, ref: `moji-sheet.jpg`, 3:4 -> `1024x1280`) — 35mm macro diorama photograph on sunlit letterpress workbench with brass type blocks & cobalt ink brayer.
25. **`character/moji-2.webp`** (`native`, refs: `moji-1.jpg`, `moji-sheet.jpg`, 3:4 -> `1024x1280`) — Silhouette-locked Japanese Edo ukiyo-e woodblock print on handmade washi paper.
26. **`character/moji-3.webp`** (`native`, refs: `moji-1.jpg`, `moji-sheet.jpg`, 3:4 -> `1024x1280`) — Silhouette-locked Prussian-blue cyanotype architectural CAD technical blueprint with crisp elevation callouts.
27. **`character/moji-4.webp`** (`native`, refs: `moji-1.jpg`, `moji-sheet.jpg`, 3:4 -> `1024x1280`) — Silhouette-locked high-gloss sofubi designer vinyl art toy on concrete Bauhaus museum plinth.
28. **`character/moji-5.webp`** (`native`, refs: `moji-1.jpg`, `moji-sheet.jpg`, 3:4 -> `1024x1280`) — Silhouette-locked rainy twilight tiled rooftop with glistening raindrops & glowing amber seed-lantern.
29. **`cards/card-back.webp`** (`native`, ref: `moji-sheet.jpg`, 3:4 -> `1024x1280`) — Risograph/Bauhaus collector festival ticket card back (`THE FOLDED CITY` / `UNFLATTEN`) with Moji marigold medallion & print registration marks.
30. **`cards/card-frame.png`** (`prompted` + local `#00FF00` key, 3:4 -> `1024x1280` RGBA) — Perforated warm-cream letterpress ticket card overlay frame with cobalt hairline border & vermilion corner registration marks.

### Phase 7: NANO BANANA MAXIMUM Visual Surfaces, Title Backdrops, Icons & Finale
31. **`surfaces/paper-bg.webp`** (`native`, 1:1 `1024x1024`) — Flat-lit archival warm cotton Risograph paper stock (`#F6F1E4`) with delicate organic pulp fibers.
32. **`surfaces/paper-grain.webp`** (`native`, 1:1 `1024x1024`) — Even neutral mid-gray fine 35mm film & letterpress micro-grain overlay texture.
33. **`surfaces/hole-hatching.webp`** (`native`, 1:1 `1024x1024`) — Hand-inked 45-degree cobalt Risograph architectural drafting hatching with vermilion registration crosshairs on warm cream paper.
34. **`surfaces/physics-tray.webp`** (`native`, 16:9 cropped `1920x480`) — Overhead birch-wood specimen tray with mitered corners, brass corner rivets, cotton-paper liner, and cobalt bottom ruler ticks.
35. **`titles/title-split.webp`** (`native`, 16:9) — Warm cotton paper with fanned cobalt/marigold/vermilion folded planes in extreme outer corners.
36. **`titles/title-lift.webp`** (`native`, 16:9) — Warm cream paper with curled outer corners revealing cobalt architectural drafting hatching & vermilion margin tabs.
37. **`titles/title-relight.webp`** (`native`, 16:9) — Midnight-indigo matte paper center flanked by 3D origami accordion pleats catching warm amber raking sunlight.
38. **`titles/title-edits.webp`** (`native`, 16:9) — Warm cream Risograph proof sheet with Bauhaus `#00C2A8`/marigold/cobalt/vermilion color calibration bars & crosshairs in outer margins.
39. **`titles/title-moji.webp`** (`native`, 16:9) — Origami-creased matte cobalt paper with five fanned art-paper swatches tucked in outer corners.
40. **`finale/finale-backdrop.webp`** (`native`, 16:9) — Giant unfolded eight-panel archival festival ticket on sunlit desk with cobalt/marigold hairline border, vermilion corner blocks, perforated notches, and uncluttered cream center.
41. **`icons/icon-lantern.png`** (`prompted` + `#00FF00` key, ref: `moji-sheet.jpg`, `512x512` RGBA) — Miniature amber glass seed-lantern in brass wire cage.
42. **`icons/icon-layers.png`** (`prompted` + `#00FF00` key, `512x512` RGBA) — Isometric exploded stack of five folded colored cotton-paper sheets.
43. **`icons/icon-peel.png`** (`prompted` + `#00FF00` key, `512x512` RGBA) — Vermilion Risograph sticker with cobalt border & curled corner revealing cream paper backing.
44. **`icons/icon-swatch.png`** (`prompted` + `#FF00FF` key, `512x512` RGBA) — Glossy `#00C2A8` glazed ceramic swatch tile with enamel droplet & brass eyelet.
45. **`icons/icon-sound.png`** (`prompted` + `#00FF00` key, `512x512` RGBA) — Miniature brushed brass desk bell with cobalt enameled horn & vermilion button.
46. **`icons/stamp-moji.png`** (`prompted` + `#00FF00` key, ref: `moji-sheet.jpg`, `512x512` RGBA) — Scalloped cream Risograph circular passport seal (`THE FOLDED CITY ★ UNFLATTEN`) featuring Moji.
