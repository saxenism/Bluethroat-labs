# Tools and Research map

The route is full screen. Its header and bottom navigation belong to the map.
The surrounding site layout still supplies the fonts, theme, metadata defaults
and analytics. The phone frame in the design export is only a test fixture.

## Editing the page

- Edit project text, status, actions and links in
  [tools-and-research.ts](../../lib/tools-and-research.ts). The keys are URL
  slugs and also identify regions. The object order sets the order in the
  toolbar and the panel controls. Keep it in sync with the region order.
- [ToolPanels](tool-panels.tsx) owns the rail, action buttons and pagination.
  [ToolDetails](tool-details.tsx) renders the scrollable sections.
  [ToolPlate](tool-plate.tsx) handles the title reveal, emblem tilt and rain.
  The full layout uses two panels from 1200px, one below 1200px, and a bottom
  sheet below 700px. Header links collapse below 1024px.
- Replace an emblem in `public/tools-and-research/world/<slug>.webp`. The same
  image supplies the floating marker, rail and detail view. The engraved image
  is generated at display resolution. The cache is bounded across resizes.
- Adjust camera poses in [navigation.js](world/navigation.js). Each entry is
  distance, azimuth in degrees, polar angle in degrees and a two-dimensional
  offset from the region anchor. The Bluethroat Labs marker is a landmark.
  The exported world contains the polygons, anchors and event descriptions.
  Adding a region also requires a pose, project record and emblem.

## Renderer

React owns the DOM and the selected project. The map engine loads only for this
route and writes projected marker positions directly to DOM nodes. Keep frame
updates out of React state. The canvas, tool panels and navigation share one
full-screen scene. The hub aborts outstanding loads and listeners when it
unmounts. Dispose new GPU resources or shared caches in
[renderer.js](world/renderer.js) when adding scene layers.

| Area | Files under `world/` |
| --- | --- |
| Terrain samples, coordinates and ground picking | `assets.ts`, `world.js` |
| Tiled terrain, ocean, parcels, roads and region outlines | `terrain.js`, `overlays.js` |
| Ink shaders, shadows, clouds and final composition | `materials.js`, `shadows.js`, `clouds.js`, `post.js` |
| Primitive shapes, transforms and mesh batching | `architecture.js`, `models.js` |
| Landscape and landmarks | `flora.js`, `country.js`, `farms.js`, `places.js`, `metaphors.js`, `temples.js` |
| Moving figures, animals, ships and effects | `actors.js`, `life.js`, `war.js` |

The terrain spans 2000 by 1125 map units. Map X and Y become world X and Z,
with world Y used for elevation. Model parts are usually arrays containing
geometry, color and a transform matrix. Builders yield between batches during
the opening flight. Three.js is pinned to r170 because the materials and
shadow pass patch specific shader chunks. Check the shaders and compare
screenshots before upgrading.

## Assets and verification

The application serves four compressed data files and six WebPs directly.
It has no runtime dependency on the HTML export. To rebuild these assets
from a compatible export, run `node scripts/pack-tools-map.mjs preview/3d.html`
at the project root. This overwrites the generated assets only. React content
and scene code are maintained separately.

Use `?still` to skip the introductory flight, `?onboard` to show the first-visit
prompt, and `?project=bluemask` to check a direct link. The older `?region=`
alias also works. The preview's `?view=map` and default URLs show the same map.
For visual comparisons use the same viewport, device scale, pointer type and
animation frame. The phone showcase has a 393 by 764 CSS pixel content area.
Test both the opening sequence and the reduced-motion path.

Performance marks include `b:start`, `b:world`, `b:terrain`, `b:overlays`,
`b:compiled`, `b:frame1`, `b:flora`, `b:places` and `b:life`. The first frame
mark records submission. The life mark follows the final scene layer.
