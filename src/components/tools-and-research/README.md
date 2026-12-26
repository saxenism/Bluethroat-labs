# Tools and Research map

The route is full screen. It uses the site’s StickyNavbar above the map and a project toolbar below it.
The surrounding site layout still supplies the fonts, theme, metadata defaults
and analytics. The phone frame in the design export is only a test fixture.

## Editing the page

- Edit project text, status, actions and links in
  [tools-and-research.ts](../../lib/tools-and-research.ts). The keys are URL
  slugs and also identify regions. The object order sets the order in the
  toolbar and the panel controls. Keep it in sync with the generated region order. Use `live` for open
  projects, `access` with the product homepage and a Request access action
  for gated projects, and `soon` with a null URL for unavailable projects.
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
  The packed world contains the polygons, anchors and event descriptions.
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
| Landscape and landmarks | `flora.js`, `country.js`, `farms.js`, `places.js`, `metaphors.js`, `temples.js`, `sanctuaries.js`, `townships.js` |
| Moving figures, animals, ships and effects | `motion.js`, `actors.js`, `life.js`, `harbor.js`, `war.js` |

The terrain spans 2000 by 1437.5 map units. Map X and Y become world X and Z,
with world Y used for elevation. Model parts are usually arrays containing
geometry, color and a transform matrix. Builders yield between batches during
the opening flight. Three.js is pinned to r170 because the materials and
shadow pass patch specific shader chunks. Check the shaders and compare
screenshots before upgrading.

## Settlement design

Keep the northern ridge continuous with the Handbook mountains and the fog
east of BlueGate. The eastern land continues into the fog beyond the playable
area. Keep the other margins ocean under the mist. New buildings should face their streets. Place the trade
that defines a neighbourhood in its central court, then use the surrounding
plots for workshops, stores, trees and drying yards. Keep decoration on the
architecture structural and reserve project emblems for the interface.

The winding lanes and workshop clusters draw on
[Manor Lords’ village layouts](https://www.gamereactor.no/manor-lords-er-allerede-en-millionselger-1512263/)
and [The Witcher 3’s world design](https://80.lv/articles/world-building-of-witcher-3).
The grouping of trades along a river route draws on
[Assassin’s Creed Mirage’s district design](https://www.ubisoft.com/en-us/company/careers/locations/articles/filipino-talent-shines-in-assassin-s-creed-mirage)
and [Red Blob Games’ town placement study](https://www.redblobgames.com/x/2503-mapgen2-towns/).

## Capital and shipping

The survey stores the wall radius, ring radius and seven gate angles in
`capital`. Each road starts at the roundabout. The wall builder places gates
on those same bearings. Pedestrians walk short errands on the spokes or
cross the plaza along a partial arc between gates. The stone bird follows the
site favicon and the rim has one red stone per project. Road detail and paving
colour depend on zoom. Hovering washes the surrounding region.

[Motion](world/motion.js) sets the simulation rate and a walking pace of
1.6 map units per simulated second. Adjust the ratios in `speed` to tune
individual kinds of travel. Camera navigation uses real time. For routes
with stops, `journey` integrates a [trapezoidal velocity profile](https://docs.wpilib.org/en/stable/docs/software/advanced-controls/controllers/trapezoidal-profiles.html).
Pass its distance fraction to `getPointAt` on the measured lane.
Offset lanes before measuring them so turns preserve the cruising speed.

[Harbor](world/harbor.js) uses the berths and trade lanes in `port`.
Calls are staggered by 160 simulated seconds. A ship spends 164–169 seconds
alongside, with one rotation taking eight minutes. The three slips fit
vessels at 1×, 1.5× and 2× the original size. Each crane takes a crate from
the bow to a wagon bound for the citadel, BlueExif or the capital. Freight
teams alternate on routes too long for one wagon to return between calls.
Check 16 simulated minutes to see both capital teams collect cargo.
The four offshore islets belong to BlueExif. BlueMask keeps the island
fort beyond the naval encounter.

## Assets and verification

The application serves four compressed data files and eight WebPs directly.
The HTML export, Python and uv are only needed to regenerate the assets.
From the repository root, with the project's Node dependencies and uv installed,
run `node scripts/pack-tools-map.mjs preview/3d.html`. Use the original six-project
export as the input. The packer unpacks it in a temporary directory and runs
`scripts/expand-tools-map.py` with pinned Python dependencies managed by uv.

The survey script preserves the existing interior and generates both extensions
from coastline control points, terrain features, river paths, roads and a fixed
random seed. It checks anchors, land shares, shared borders, street frontages and
river crossings before packing. Bridges are derived from intersections of
roads, lanes and waterways. The renderer uses the same footprints to interrupt
paving and carry caravans over each deck. The zoom transition for paving
depends on camera distance. The hover outline follows the terrain shader’s
intersection with the tide at the coast.

Grimoire borders the capital beneath the western extension of the Handbook
ridge. Bookbinding halls, courier yards and pigeon towers anchor the lanes.
BlueTriage lies southwest of BlueGate, with sorting courts, registries and
river warehouses. The survey stores open streets, building plots and
gardens in `wards`. The clusters of outbuildings around halls draw on the
[West Stow excavations](https://www.cambridge.org/core/books/early-medieval-britain/early-anglosaxon-england-settlement-society-and-culture/35C32DD9586A6B34D8E010105696CDBF). The shared shop models and walkers live in
[townships.js](world/townships.js).

Map sizes come from the generated metadata. The height and vegetation grids use
2049 by 1473 samples. Regenerate all four data files together after survey edits.

The six original emblems come from the export. Edit the Grimoire and BlueTriage
`-full.svg` sources under `public/tools-and-research/emblems` and repack to
regenerate their WebPs. For new locations, add the region to the survey,
match its slug and order to the project record, and supply its emblem, camera
pose and scene builder. The citadel and temple use local coordinates relative
to their respective region anchors.

Use `?still` to skip the introductory flight, `?onboard` to show the first-visit
prompt, and `?project=bluemask` to check a direct link. The older `?region=`
alias also works. The preview's `?view=map` and default URLs show the same map.
For visual comparisons use the same viewport, device scale, pointer type and
animation frame. The phone showcase has a 393 by 764 CSS pixel content area.
Test both the opening sequence and the reduced-motion path.

Performance marks include `b:start`, `b:world`, `b:terrain`, `b:overlays`,
`b:compiled`, `b:frame1`, `b:flora`, `b:places` and `b:life`. The first frame
mark records submission. The life mark follows the final scene layer.
