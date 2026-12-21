# Excelsior Terrain-Clay Engine v0.1

> Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-20. Status: Built · Locally Tested (headless Chromium with software WebGL only) · Deployed to GitHub Pages · **not phone-verified**. Works with: Android Chrome. Questions or changes: bring them back to Hark. Always in beta. Show the work.

Open: https://wizlawz.github.io/rvlxnx/excelsior-demo/

## Gaps first
- **Not run on a phone.** Every number below comes from Hark's sandbox: headless Chromium with SwiftShader, which is software rendering. That gave about 2 fps there, which says nothing about a phone GPU. The 30 fps target is **unmeasured**.
- **She does not look like the poster or the 1489 clip yet.** v0.1 gets the parts: full body, rigid clay plates with dark seams, silver hair locks, large cyan eyes, a glowing cyan chest core, and a terraced green island with a lighthouse. What it lacks is the sculpted, painterly finish. The figure reads as plated tubes, the face is simple, the hair is chunky but stiff, and the lighting is plain.
- **The face rig is a simple one, not morph targets.** Eyelids are hemispheres that rotate. The mouth is a curve rebuilt per expression. Brows move. Cheeks and brows rise through terrain presets on her face heightfield.
- **Voice uses Chrome's speech recognition**, which sends audio to Google. With no recognition available, touch and MENU still work.
- **Sculpt words work where you last touched** (her chest at first), because a spoken word has no position.
- Plates slide and settle as one rigid unit each. Each plate's slide is limited to half its gap, so plates never overlap. There is no full physics collision between plates.

## What she is
- **No prebuilt character mesh.** A procedural rig of joints carries lathe surfaces (torso, limbs, head). Each surface is covered with **rigid terraced clay plates** set over a dark synth under-suit, with small gaps between them. Thin cyan lines in the under-suit show through those gaps.
- **Terrace rule** (skin and island alike): H is the height in clay units, L = floor(H/Δh) and Y = L·Δh. Each level is shaped as a plateau, a sidewall and a contour rim. Δh defaults to 0.25 units. On her skin, 1 unit is 2 cm, so one layer is 5 mm. On the island, 1 unit is 0.5 m, so one layer is 12.5 cm. MENU › TERRAIN MATH shows H, L, Y and cliff D = |Li − Lj|·Δh at your last touch.
- **Layer order** in every animation step:
  1. Exoskeleton structure (pose).
  2. Muscle deformation (breathing raises the chest plates through layers).
  3. Expression rig (lids, mouth, brows, face presets).
  4. Terrain surface (plates slide within their gap and settle into their seams when she is still).
  No part is ever scaled during animation.
- **Exoshear:** a cyan wireframe exoskeleton, hidden by default. It marks these points: cervical, shoulders, spinal (lumbar, thoracic), hips, knees, ankles, eyes, mouth and jaw, plus ribs.
- **Motion modes:**
  - Claymation: 24 fps stepped, with surface boil.
  - Stop Motion: 12 fps stepped.
  - Playful Clay: springy bounce of the body parts. Plates jostle but never stretch.
  - 3D Smooth: full frame rate.
  - Idle movement runs in every mode: breathing, sway, head turn, hair sway, blinks, and a wave on load.
- **Background idle:** when you leave her alone for 20 s, she cycles through blink, smile, surprise, wink, deep breathing, and raise, lower and flatten on a patch of the island. Flatten restores the patch.

## Using her
- **Front door:** her, a mic, Hands-free and MENU. Nothing else.
- **Touch:** drag on her skin to sculpt. Slide up raises the land; slide down lowers it. Drag anywhere else to turn the view, and pinch to move closer.
- **Voice:** say any of these words:
  - Expressions: smile · blink · wink · surprise · neutral
  - Sculpt tools: raise · lower · flatten · terrace · smooth · erode · expand · contract
  - Motion: claymation · stop motion · playful · smooth motion
  - Skeleton: show skeleton · hide skeleton
  - Other: breathing · wave · island · skin · reset · reset island
  A bare "smooth" means the sculpt tool; "smooth motion" means the mode.
- **MENU:**
  - Target (her skin or the island)
  - Tools: Slide, Raise, Lower, Flatten, Terrace, Smooth, Erode, Expand, Contract, Paint
  - Radius, Intensity, and Layer step for the skin and for the island
  - Clay palette to smear onto her plates
  - Reset skin, Reset island
  - Motion modes, Wave, Breathing cycle, Background idle
  - Exoshear, Expressions
  - Terrain math, Performance, Voice help, About

## Sandbox measurements (harness-only, `tools/measure.py`)
412×804 viewport, DPR 2 (capped to 1.5 in the page), SwiftShader. See `shots/measure.json` in Hark's workspace for the raw numbers.
- Load: 772,913 bytes in total (three.js about 671 KB of that); scene ready in 9.7 s in the software renderer.
- Scene: 139 draw calls, about 92k triangles, 141 rigid plates, 18,393 sculpt units.
- Frame rate: **2.0 fps** measured over 5 s in software WebGL (the page's own meter said 11–12). This is a CPU-rendered number, not a phone number.
- Checks run in the harness:
  - The words smile, show/hide skeleton, stop motion, raise and reset each acted. Raise lifted 106 units; reset brought every unit back to 0.
  - A slide up on her chest raised 293 units.
  - The front door shows only three buttons: mic, Hands-free and MENU.
  - No page errors.
