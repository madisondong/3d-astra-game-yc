# Escher Universe

**[Explore the city](https://escher-universe.phamdinhdong02.chatgpt.site/)** · [Ride with an ant](https://escher-universe.phamdinhdong02.chatgpt.site/?view=loop&follow) · [Enter the second sky](https://escher-universe.phamdinhdong02.chatgpt.site/?view=infinity) · [Read the English prompt](concepts/dreamer/PROMPT.txt)

A city sleeps inside a face. In the palm of its hand, a silver globe reflects the room behind you. The woman in that room is holding a smaller globe.

[![The Dreamer. A carved face, a steep city, a waterwheel and a convex mirror share one orbit above the clouds.](docs/dreamer.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/)

Choose **Play film** for a continuous 96-second trip with an original score. Or select a detail in the city and take the camera yourself. Drag to orbit, scroll or pinch to zoom, and use Shift-drag or two fingers to pan. The camera stays within a limited arc around the architecture to preserve the impossible joins.

## Seven views

| Key | View | Try this |
| --- | --- | --- |
| 1 | [The Dreamer](https://escher-universe.phamdinhdong02.chatgpt.site/) | Find the little doorway beneath the city. |
| 2 | [The Hourglass](https://escher-universe.phamdinhdong02.chatgpt.site/?view=time) | Reverse time while the sand is falling. |
| 3 | [Three Gravities](https://escher-universe.phamdinhdong02.chatgpt.site/?view=gravity) | Turn the world until a traveler on the wall is upright. |
| 4 | [The Perpetual Mill](https://escher-universe.phamdinhdong02.chatgpt.site/?view=water&follow) | Follow one gold drop all the way back to the lip. |
| 5 | [One Surface](https://escher-universe.phamdinhdong02.chatgpt.site/?view=loop&follow) | Ride a complete circuit. It takes a second lap to recover your original orientation. |
| 6 | [The Observer](https://escher-universe.phamdinhdong02.chatgpt.site/?view=mirror) | Orbit the silver sphere, then enter the smaller one in its reflection. |
| 7 | [The Infinite Pair](https://escher-universe.phamdinhdong02.chatgpt.site/?view=infinity) | Look through the globe between the faces and enter the city again. |

[![The Infinite Pair. Two faces wind out of a continuous ribbon around a planet containing the city.](docs/infinity.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?view=infinity)

The scene selector and arrow buttons work on touch screens. **Space** starts or pauses the film. Drag the timeline to seek or the artwork to take over the camera. **P** freezes motion, **R** reverses time and **M** toggles sound. **H** hides the controls, **S** saves a clean PNG, **F** toggles fullscreen where available, **I** opens the guide and **Home** returns to the opening view. The site opens quietly and respects reduced motion.

The doorway and the guide lead to [the original Printworks](https://escher-universe.phamdinhdong02.chatgpt.site/?press), where you can draw in gold and find your gesture again on the next lap. Its [instructions and construction notes](PRINTWORKS.md) are preserved with the original concept paintings.

## Inside the film

| [Three gravities at 0:22](https://escher-universe.phamdinhdong02.chatgpt.site/?film=22.4&pause&clean) | [The apparent climb at 0:33](https://escher-universe.phamdinhdong02.chatgpt.site/?film=33.4&pause&clean) |
| --- | --- |
| [![Walkers on perpendicular treads](docs/gravity.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?film=22.4&pause&clean) | [![The zigzag aqueduct powers a brass wheel](docs/tide.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?film=33.4&pause&clean) |
| [A six-legged close-up at 0:51](https://escher-universe.phamdinhdong02.chatgpt.site/?film=50.84&pause&clean) | [The reflected rotunda at 1:03](https://escher-universe.phamdinhdong02.chatgpt.site/?film=62.9&pause&clean) |
| [![A jointed copper ant on a metal lattice](docs/ant.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?film=50.84&pause&clean) | [![The printmaker reflected in a silver sphere](docs/mirror.jpg)](https://escher-universe.phamdinhdong02.chatgpt.site/?film=62.9&pause&clean) |

Every image here is a frame from the Three.js renderer. The links open the live scene at that instant. Tap the image in the player or press **H** to bring back the controls.

- [The stairs](src/dream/walk.ts) give each traveler a local up direction. A riser for one pair of feet is a tread for another.
- [The aqueduct](src/dream/course.ts) loses height in its own gravity frame on every run. A view-dependent shear makes the end share a sightline with the start of the waterfall.
- [The Möbius lattice](src/dream/knot.ts) turns its surface normal through half a revolution each lap. The six legs and [the riding camera](src/dream/voyage.ts) use the same moving frame.
- [The convex mirror](src/dream/mirror.ts) reflects a room built behind the eye. [The twin portraits](src/dream/coil.ts) share a continuous strip, and the globe between them uses a second render of the city.
- [The lens](src/dream/film.ts) combines two cameras during each crossing and adds depth of field, bloom, a subtle vignette and periodic grain.

## Run locally

Use Node.js 22.13 or later in the 22.x line, or Node.js 24, with npm and a browser that supports WebGL 2.

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the local URL Vite prints. The production build works from a single `dist/index.html`, including shaders, audio, textures and fonts. The JPEGs in `dist` are separate preview images for sharing links. Run `npm run preview` to check the compiled version.

The development server also has a [WebGL frame check](http://127.0.0.1:5173/atelier.html?verify=1), a [film contact sheet](http://127.0.0.1:5173/atelier.html?sheet=film&cols=6&rows=6) and a [two-lap camera study](http://127.0.0.1:5173/atelier.html?sheet=ride&cols=6&rows=5). Choose any thumbnail to inspect its frame. The diagnostics stay out of the production bundle.

## Art and sound

The original world draws on spatial ideas from M. C. Escher’s *Relativity*, *Ascending and Descending*, *Waterfall*, *Möbius Strip II*, *Hand with Reflecting Sphere*, *Bond of Union* and *Print Gallery*. The sculptures, architecture, machinery and inhabitants are modeled in code. ImageGen supplied the [sky, stone and island textures](concepts/dreamer/PALETTE.md).

The instrumental score was generated for the film with Sound, then level-adjusted, faded and encoded for local playback. Web Audio keeps it in time when you scrub or reverse. Typography uses Lora and Be Vietnam Pro through Fontsource. The release includes font and Three.js licenses.

This project was built through multiple iterations in Codex. The [single English prompt](concepts/dreamer/PROMPT.txt) consolidates the final creative direction for anyone who wants to remake it.
