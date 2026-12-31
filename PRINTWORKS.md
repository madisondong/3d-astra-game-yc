# Escher Universe · The Printworks

[Back to the Dreamer](README.md)

**[Visit the Printworks](https://escher-universe.phamdinhdong02.chatgpt.site/?press)** · [Read the original prompt](concepts/escher-universe/ESCHER-UNIVERSE-PROMPT.txt) · [See the three concept plates](concepts/escher-universe/)

Draw a single stroke of gold on a torn sheet. A printer standing on a wall takes it across the hall. When the press returns your print, look inside it. Stay for the next lap to find the person who remembers how you moved your hand.

[![The opening of Escher Universe. A flywheel turns under falling ink beside a stairway that climbs back to its beginning.](docs/press-hall.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?press)

## Play

The printworks opens directly into an 80-second loop. Select **Draw in gold** to stop at the sheet. Drag once on the paper with a mouse, pen or finger, then release. If you watch without drawing, the printer paints an S. A short pause midway through a stroke makes the next lap especially easy to recognize.

Drag the flywheel rim in either direction or swipe left and right across the hall. A tall phone has a separate brass dial. **Save print** previews your engraving before saving a PNG. The drawing lives in memory for the current visit.

| Control | Action |
| --- | --- |
| Space or K | Play or pause |
| R | Reverse playback |
| Left or right arrow | Move three seconds, or a fifth of a second with Shift |
| 1–5 | Jump to a chapter |
| D / S | Draw / save the print |
| M | Toggle sound |
| H | Hide or show the controls |
| F / I | Fullscreen or focused view / help |

Use a browser with WebGL 2. Sound starts muted. Reduced motion starts the scene paused. The three sound effects and both typefaces are packaged with the game.

## Look closer

The links below open the live renderer paused at the indicated moment. Press play to continue.

| Time | Detail |
| --- | --- |
| [0:08](https://escher-universe.phamdinhdong02.chatgpt.site/?at=8.07) | Follow the silver bubble over the depth change in the ink channel. |
| [0:26](https://escher-universe.phamdinhdong02.chatgpt.site/?at=26.35) | Watch both pairs of shoes as the printers exchange one sheet. Run it backward. |
| [0:38](https://escher-universe.phamdinhdong02.chatgpt.site/?at=38) → [0:54](https://escher-universe.phamdinhdong02.chatgpt.site/?at=54) | Find the chip in the stone and follow the copper plate around all four flights. |
| [1:04](https://escher-universe.phamdinhdong02.chatgpt.site/?at=64.19) | Trace the arch from the print into the stonework on the right. |
| [1:09](https://escher-universe.phamdinhdong02.chatgpt.site/?at=68.93) | Look for another printer holding a smaller copy of the same print. |
| [Next lap](https://escher-universe.phamdinhdong02.chatgpt.site/?at=84.78) | See the distant painter demonstrate the default stroke. Play through the seam in one visit to see your own. |

[![Two printers on perpendicular floors exchanging the marked page.](docs/handoff.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?at=26.35)

## Run locally

Use Node.js 22.13 or later in the 22.x line, or Node.js 24, and npm.

```sh
npm ci
npm run dev
```

Append `?press` to the local URL that Vite prints. To test and preview a release, run

```sh
npm test
npm run build
npm run preview
```

The interactive build is a self-contained `dist/index.html`. Open it locally or serve the `dist` directory on a static host. The original social preview is available as `press-hall.jpg`.

### Repeat the visual checks

With the development server running, open these local routes.

- [Frame comparison](http://127.0.0.1:5173/studio.html?verify=1) reads back WebGL pixels at three sizes. It checks rewinding, the loop seam, direct seeks, the signature, the drawing ray, print export and WebGL errors.
- [Contact sheet](http://127.0.0.1:5173/studio.html?cols=3&w=960&h=540&times=0,8,16,26,34,38,54,56,64,69,74,84) renders selected times. Each frame opens its shot in the player.
- [Performance sample](http://127.0.0.1:5173/studio.html?benchmark=1&w=1280&h=720&times=0,6,16,26,38,56,64,69,83) measures frame intervals, triangle counts and draw calls on the current device.

These diagnostics stay out of the production build.

[![The over-the-shoulder view of the finished impression and a second printer inside it.](docs/the-impression.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?at=64.19)

## Construction

The architecture, figures, machinery and paper are procedural Three.js meshes. A single reversible clock controls the camera, ragged paper, articulated hands and feet, flywheel, ink, falling sheets and replay. An off-axis lens preserves impossible joins. The staged viewpoints are part of the illusions, so dragging changes time along the choreographed path.

| Source | Purpose |
| --- | --- |
| [Direction](src/direction.ts) and [player](src/player.ts) | Camera choreography, chapter boundaries, timing, drawing and replay |
| [Stairs](src/stairs.ts) and [ink](src/ink.ts) | Rising steps and descending channels whose endpoints share sightlines |
| [Handoff](src/handoff.ts) and [portrait](src/portrait.ts) | Two local gravity frames, a common sheet and articulated printers |
| [Impression](src/impression.ts) and [edition](src/edition.ts) | Three nested render targets, alignment at the edge and local PNG export |
| [Surface shader](src/ground.ts) and [finishing pass](src/finish.ts) | Directional hatching, paper grain, wet reflections, shadows and depth outlines |
| [Audio](src/audio.ts) | Reversible stereo recordings, positional sound and paper cues |

## Art and sound

The four spatial ideas come from M. C. Escher’s *Waterfall*, *Relativity*, *Ascending and Descending* and *Print Gallery*. The printworks is an original scene. The [ImageGen concept frames and prompts](concepts/escher-universe/PROMPTS.md) guided an iterative Three.js implementation. The images in this README are actual WebGL renders. The concept paintings are excluded from the player.

The mechanical press, flowing ink and paper effects were generated for this project with Sound, edited into local clips and mixed with Web Audio. Typography uses Lora and Be Vietnam Pro via Fontsource. The built HTML includes the Three.js and font licenses.
