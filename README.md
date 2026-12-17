# Love in Bloom

Three baby-pink lilies and two blue moth orchids unfold over 32 seconds. Five short messages follow the curves of the petals. Tap a line to read it in larger type, then drag to turn the finished bouquet.

![Pink lilies and blue orchids with lettering on their petals, tied with an ivory bow](docs/bouquet.png)

## Run locally

Use Node.js and npm. The project was tested with Node.js 20.19.5 and npm 10.8.2.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite in a browser with WebGL 2 enabled. No API keys or external services are needed.

| Action | Control |
| --- | --- |
| Replay from the opening | Press **R** |
| Enlarge a phrase | Tap or click the lettering on an open petal |
| Rotate the finished bouquet | Drag with a mouse or one finger |
| Zoom after the reveal | Scroll or pinch |

To inspect a particular frame, append `?seek=15&pause` to the local URL for a lily close-up or `?seek=31.9&pause` for the full bouquet.

## Make it personal

Edit the five strings in [textAtlas.js](src/utils/textAtlas.js). Keep them short and omit the final period. The renderer adds a period and a gap between sentences. In `makePetalTexture()`, adjust `rows` for line density and `gap` for sentence spacing.

| To change | Edit |
| --- | --- |
| Flower positions, tilt, size and opening order | [petalCoordinates.js](src/utils/petalCoordinates.js) · `heads` |
| Lily curls and colour | [petalCoordinates.js](src/utils/petalCoordinates.js) · `makeTepalGuide` and `drawLilyTepal` |
| Orchid petals and colours | [orchid.js](src/utils/orchid.js) |
| Camera movement and timing | [growthTimeline.js](src/animations/growthTimeline.js) |
| Lettering contrast and petal shading | [silk.js](src/shaders/silk.js) |

## Build and share

- **Static website** — Run `npm run build` and serve the contents of `dist/`. Relative asset paths support hosting under a repository subdirectory. Use `npm run preview` to test the build locally.
- **Offline gift** — Run `npm run build:single` and share `dist-single/index.html`. The recipient can open that file directly in a WebGL-capable browser.

React Three Fiber renders the scene with Three.js. GSAP coordinates the camera and the bloom, and GLSL shaders carry the text along the petals as they unfold.

## License

[ISC](LICENSE)
