# /// script
# requires-python = ">=3.11,<3.15"
# dependencies = ["numpy==2.4.2", "shapely==2.1.2", "scipy==1.17.1"]
# ///
"""Build the enlarged survey from the uncompressed designer export."""

import json
import sys
from pathlib import Path

import numpy as np
import shapely as geo
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline

root = Path(sys.argv[1])
world = json.loads((root / "world-json").read_bytes())
meta = world["meta"]
step = meta["texel"]
old_shape = meta["NY"], meta["NX"]
shape = 1473, 2049
y, x = np.ogrid[: shape[0], : shape[1]]
x, y = x * step, y * step
rng = np.random.default_rng(731)
meta.update(NX=shape[1], NY=shape[0], W=x.max(), H=y.max())


def height_bytes(h):
    values = np.rint((h + meta["hOff"]) * meta["hScale"]).astype("<i2")
    return np.diff(
        np.diff(values, axis=0, prepend=np.int16(0)), axis=1, prepend=np.int16(0)
    ).tobytes()


def noise(period):
    size = np.ceil(np.array(shape) / period).astype(int)
    return nd.zoom(rng.standard_normal(size), np.array(shape) / size, order=1)


def smooth(v):
    v = np.clip(v, 0, 1)
    return v * v * (3 - 2 * v)


def points(line):
    return np.round(line.coords, 2).tolist()


def coast(vertices):
    # Displace the shoreline at several scales while preserving long headlands.
    ring = geo.Polygon(vertices).buffer(27).buffer(-27).segmentize(3).exterior
    coords = np.array(ring.coords)
    for spacing, scale in [(20, 7), (5, 3), (1, 1)]:
        offsets = rng.normal(0, scale, (len(coords) // spacing, 2))
        coords += nd.zoom(offsets, (len(coords) / len(offsets), 1), order=1)
    coords[-1] = coords[0]
    return max(
        geo.get_parts(geo.Polygon(coords).buffer(0)), key=lambda p: p.area
    ).simplify(0.45)


def raster(poly):
    return geo.contains_xy(poly, x, y)


def distance(mask):
    return (nd.distance_transform_edt(mask) - nd.distance_transform_edt(~mask)) * step


def byte(v):
    return np.clip(np.rint(v), 0, 255).astype("u1")


# Keep the eastern ridge, gate and its continuation into fog in the original frame.
old = geo.Polygon(world["land"]).buffer(0)
west = coast(
    [
        (34, 352),
        (51, 123),
        (188, 59),
        (358, 34),
        (496, 52),
        (681, 72),
        (818, 182),
        (770, 442),
        (583, 494),
        (500, 537),
        (368, 574),
        (276, 586),
        (148, 622),
        (57, 533),
    ]
)
south = coast(
    [
        (334, 873),
        (435, 814),
        (559, 798),
        (680, 734),
        (852, 848),
        (1230, 859),
        (1608, 907),
        (1699, 1045),
        (1654, 1183),
        (1540, 1280),
        (1418, 1341),
        (1280, 1302),
        (1120, 1337),
        (895, 1270),
        (731, 1230),
        (628, 1162),
        (535, 1124),
        (488, 1027),
        (403, 1010),
        (356, 944),
    ]
)
# Taper the western bay back into the Exif headland.
south = south.union(
    coast(
        [
            (380, 872),
            (423, 789),
            (486, 745),
            (503, 661),
            (490, 574),
            (449, 535),
            (555, 493),
            (698, 589),
            (694, 852),
        ]
    )
)
# The level quay tapers into the beach beyond both ends of the stone wall.
# Use this same waterline for the survey, hover polygons and terrain grading.
quay = [
    (224, 585),
    (229, 586),
    (234, 589),
    (241, 590),
    (382, 590),
    (388, 589),
    (390, 585),
    (393, 580),
    (398, 577),
]
west = west.union(geo.Polygon([(209, 553), *quay, (404, 557), (312, 525)]))
# Carry the northern watershed over the former inlet.
west = west.union(
    geo.Polygon(
        [
            (565, 112),
            (636, 85),
            (685, 81),
            (709, 90),
            (731, 85),
            (753, 97),
            (771, 93),
            (794, 101),
            (814, 97),
            (842, 110),
            (872, 123),
            (900, 193),
            (576, 222),
        ]
    )
    .buffer(5)
    .buffer(-5)
)
mainland = geo.Polygon(geo.union_all([west, south, old]).exterior)
world["land"] = points(mainland.exterior)
# Move the islets, wrecks and sea encounter south toward the offshore fort.
# The merchant channel runs west from the quay, north of this island chain.
for key, (dx, dy) in {
    "holm": (-145, 99),
    "skerry": (-188, 42),
    "isle_a": (-152, 561),
    "isle_b": (-176, 513),
    "isle_c": (-134, 558),
}.items():
    world["islands"][key] = [[a + dx, b + dy] for a, b in world["islands"][key]]
wrecks = iter([(177, 967), (319, 1024), (119, 1010)])
for icon in world["icons"]:
    if icon["kind"] == "wreck":
        icon["x"], icon["y"] = next(wrecks)
    # Shift one watermill upstream to clear the rebuilt valley crossing.
    if icon["kind"] == "mill" and icon["y"] == 806:
        icon.update(x=1229, y=777)
    if icon["kind"] == "serpent":
        icon.update(x=112, y=799)


def polygon(coords):
    return geo.Polygon(coords).buffer(0)


def curve(knots, spacing=1.5):
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(knots, axis=0), axis=1))]
    return CubicSpline(length, knots, bc_type="natural")(
        np.linspace(0, length[-1], int(length[-1] / spacing) + 2)
    )


def frontier(knots, seed):
    """Trace broad, smooth watersheds with small locally correlated deviations."""
    random = np.random.default_rng(seed)
    coords = curve(knots, 1.6)
    tangent = np.gradient(coords, axis=0)
    normal = np.column_stack((-tangent[:, 1], tangent[:, 0]))
    normal /= np.linalg.norm(normal, axis=1)[:, None]
    edge = np.arange(len(coords))
    fade = np.minimum(1, np.minimum(edge, edge[::-1]) / 16)
    for scale, width in [(11, 5), (4, 1.8), (1, 0.8)]:
        noise = nd.gaussian_filter1d(random.normal(size=len(coords)), scale)
        noise *= width / noise.std()
        coords += normal * (noise * fade)[:, None]
    return coords.tolist()


regions = world["regions"]
original = {
    r["id"]: max([polygon(p) for p in r["polygons"]], key=lambda g: g.area)
    for r in regions
}
# Follow the original capital boundary for the eastern limit of the bookbinders' district.
upper = polygon(
    [(0, 0), (1000, 0), (1000, 500), (798, 538), (693, 509), (580, 513), (0, 595)]
)
foothill = original["blueexif"].intersection(upper)
southland = mainland.difference(old.union(west))
# Use the same line for both neighbours. Follow the valley floor, bend
# around the registries and turn north again along the foothills.
valley = polygon(
    frontier(
        [
            (955, 1410),
            (964, 1285),
            (950, 1226),
            (981, 1184),
            (1053, 1166),
            (1094, 1124),
            (1081, 1060),
            (1100, 1004),
            (1168, 975),
            (1247, 1005),
            (1300, 987),
            (1322, 945),
            (1291, 893),
            (1304, 841),
            (1385, 791),
            (1445, 806),
            (1514, 789),
            (1558, 738),
            (1640, 746),
            (1730, 692),
        ],
        410,
    )
    + [(1750, 1450)]
)
exchange = valley.intersection(original["bluepaper"].union(original["blueskills"]))
archive = west.difference(old).union(foothill)
triage = exchange.union(southland.intersection(valley))
remaining = southland.difference(valley)
shoreward = remaining.intersection(
    polygon([(0, 440), (710, 440), (650, 873), (584, 1020), (402, 1040), (0, 1050)])
)
# Join the former coast before drawing the divide. The upper bend wraps
# around BlueMask, the lower bend follows the river out of the marsh.
fields = (
    remaining.difference(shoreward)
    .union(original["bluemask"])
    .union(original["bluepaper"].difference(exchange))
)
divide = frontier(
    [
        (1015, 800),
        (1032, 846),
        (1009, 887),
        (946, 917),
        (928, 965),
        (934, 1011),
        (901, 1049),
        (836, 1066),
        (809, 1105),
        (821, 1160),
        (796, 1223),
        (741, 1320),
    ],
    219,
)
marsh = fields.intersection(polygon([(0, 0), (1015, 0)] + divide + [(0, 1380)]))
districts = {
    **original,
    "grimoire": archive,
    "bluetriage": triage,
    "blueexif": original["blueexif"].difference(foothill).union(shoreward),
    "bluepaper": fields.difference(marsh).buffer(0),
    "bluemask": marsh.buffer(0),
    "blueskills": original["blueskills"].difference(exchange),
}
# The export rounds each side of a junction independently. Close the small
# gaps against the longest adjoining edge, leaving the foggy east uncharted.
for gap in geo.get_parts(mainland.difference(geo.union_all(list(districts.values())))):
    shared = {
        key: gap.boundary.intersection(district).length
        for key, district in districts.items()
        if key != "bluegate" and gap.intersects(district)
    }
    if shared:
        owner = max(shared, key=shared.get)
        districts[owner] = districts[owner].union(gap)
citadel = [399, 319]
temple = [1460, 1032]
for i, (anchor, name, description) in enumerate(
    [
        (
            citadel,
            "Grimoire",
            "Launch cloud agents from Telegram with your own permissions.",
        ),
        (
            temple,
            "BlueTriage",
            "Check the evidence, scope and severity of bug reports.",
        ),
    ]
):
    slug = name.lower()
    regions.insert(
        i + 1,
        {
            "id": slug,
            "name": name,
            "real": description,
            "soon": False,
            "url": f"https://{slug}.bluethroatlabs.com/",
            "anchor": anchor,
        },
    )
for i, r in enumerate(regions):
    r["n"] = i + 1
    r["polygons"] = [
        points(p.exterior) for p in geo.get_parts(districts[r["id"]]) if p.area > 3
    ]
    if r["id"] == "blueexif":
        r["polygons"] += [
            world["islands"][k] for k in ["isle_a", "isle_b", "isle_c", "skerry"]
        ]
    if r["id"] == "bluemask":
        r["polygons"].append(world["islands"]["holm"])
# Keep the hand-drawn internal lines except where new towns join the old districts.
cuts = foothill.union(exchange).buffer(1)
borders = [
    geo.LineString(line).difference(cuts)
    for line in world["borders"]
    if not (line[0][0] == 1050 and line[-1] == [1015, 800])
]
for poly in [archive, triage, shoreward]:
    borders.append(poly.boundary.difference(mainland.boundary.buffer(0.6)))
borders.append(geo.LineString(divide).intersection(fields))
world["borders"] = [
    points(p) for line in borders for p in geo.get_parts(line) if p.length > 2
]

land = raster(mainland)
for island in world["islands"].values():
    land |= raster(polygon(island))
shore = distance(land)
extension = raster(west.union(south).union(southland))
blend = smooth((distance(raster(old)) + 2) / 28)
blend = np.maximum(blend, smooth(nd.distance_transform_edt(~extension) / 18))
blend[old_shape[0] :] = 0
blend *= smooth((x - 470) / 55)
blend *= smooth((np.hypot(x - 550, y - 980) - 100) / 40)
h0 = np.fromfile(root / "height-bin", "<u2").reshape(old_shape)
h0 = h0.cumsum(0, dtype="u2").cumsum(1, dtype="u2") / meta["hScale"] - meta["hOff"]
layers = np.zeros((4, *shape), dtype="u1")
layers[:, : old_shape[0], :] = np.fromfile(root / "layers-bin", "u1").reshape(
    4, *old_shape
)
rough = noise(48) + 0.51 * noise(17) + 0.26 * noise(7) + 0.09 * noise(3)
uplands = np.zeros(shape)
for a, b, rx, ry, high in [
    (135, 261, 82, 106, 46),
    (273, 186, 105, 80, 60),
    (437, 164, 129, 59, 65),
    (590, 204, 103, 76, 50),
    (808, 1168, 82, 59, 25),
    (1618, 1145, 41, 102, 27),
]:
    uplands += high * np.exp(-(((x - a) / rx) ** 2) - ((y - b) / ry) ** 2)
h = np.maximum(3, 10 + rough * 2 + uplands * (1 + rough * 0.33))
h *= smooth(shore / 37)
h += np.clip(shore * 0.45, -29, 2)
h[: old_shape[0]] += (h0 - h[: old_shape[0]]) * blend[: old_shape[0]]
# A single craggy crest with two shoulders and a lower saddle. Do this
# *after* blending the export so the old coastline cannot cut the ridge.
ridge_y = np.interp(
    x,
    [540, 613, 665, 714, 766, 806, 843, 900],
    [184, 176, 141, 148, 134, 150, 185, 199],
)
crest = np.abs(y - ridge_y + rough * 5)
ridge = smooth((x - 543) / 68) * smooth((904 - x) / 80) * smooth(shore / 38)
relief = np.interp(
    x,
    [560, 615, 644, 686, 715, 751, 789, 825, 875],
    [72, 79, 60, 85, 61, 76, 70, 77, 70],
)
ridge_height = (
    (relief + np.clip(rough * 15, -24, 32)) * np.exp(-((crest / 39) ** 2)) * ridge
)
# Zero outside the ridge is a mask, not a floor for underwater samples.
np.maximum(h, ridge_height, out=h, where=ridge_height > 0)
# Protect the stepped waterfront and the flat parade ground.
wharf = (
    smooth((87 - np.abs(x - 311)) / 17)
    * smooth((y - 530) / 24)
    * smooth((606 - y) / 12)
)
quay_edge = np.interp(x, *zip(*quay))
h += (np.clip((quay_edge - y) * 1.3, -8, 2.6) - h) * wharf
capital_radius = np.hypot(x - 1010, y - 588)
h += (h[round(588 / step), round(1010 / step)] - h) * smooth((81 - capital_radius) / 19)
for (a, b), level in [(citadel, 18), (temple, 10)]:
    radius = np.hypot(x - a, y - b)
    h += (level - h) * smooth((145 - radius) / 50)


# Extend the former tidal outlets to the new coast. The millrace feeds
# the sorting town, curving under the temple causeway.
river_mask = np.zeros(shape, bool)
riverbed = np.zeros(shape)
for key, knots in {
    "millrace": [
        (1315, 1011),
        (1308, 1066),
        (1361, 1113),
        (1420, 1140),
        (1460, 1140),
        (1500, 1140),
        (1520, 1196),
        (1494, 1360),
    ],
    "blot": [(790, 1023), (841, 1095), (925, 1176), (1060, 1205), (1082, 1345)],
    "blot_c": [(704, 1019), (644, 1075), (605, 1178)],
}.items():
    river = world["rivers"][key]
    # Blend the old outlets into winding, shallow inland channels.
    if key == "millrace":
        del river[next(i for i, p in enumerate(river) if p[1] > 918) :]
        knots = [(1324, 943), (1326, 960), *knots]
    path = curve([river[-1][:2], *knots], 1)
    river.extend(
        np.column_stack(
            [
                path[1:],
                np.maximum(0.48, river[-1][2] - np.arange(1, len(path)) * 0.054),
                np.linspace(river[-1][3], 3.45, len(path) - 1),
            ]
        )
        .round(2)
        .tolist()
    )
    a, b = np.rint(path / step).astype(int).T
    river_mask[b, a] = True
    riverbed[b, a] = np.array(river[-len(path) :])[:, 2] - 0.35
river, nearest = nd.distance_transform_edt(~river_mask, return_indices=True)
river *= step
h += (10 - h) * smooth((48 - np.hypot(x - 1460, y - 1140)) / 18)
h += (
    (riverbed[tuple(nearest)] - h) * smooth((13 - river) / 10) * smooth((shore + 4) / 6)
)
del nearest, riverbed
# Blending in the old relief can expose a strip outside the surveyed coast.
# Keep offshore samples below low tide without filling river mouths.
np.minimum(h, -0.45 * step, out=h, where=~land)
h = h.clip(-40, 155)
layers[0] = byte(shore * 2 + 128)
layers[2] = byte(layers[2] * blend)
layers[3] = byte(
    layers[3] * blend
    + (1 - blend) * land * np.round(smooth((rough + 0.5) / 2) * 10) * 14
)


def route(name, knots):
    world["roads"][name] = np.round(curve(knots), 2).tolist()


route(
    "summon",
    [
        (1010, 588),
        (943, 549),
        (855, 481),
        (759, 458),
        (673, 425),
        (559, 413),
        (481, 438),
        (421, 430),
        (399, 391),
    ],
)
route(
    "verification",
    [
        (1736, 570),
        (1631, 636),
        (1588, 728),
        (1597, 840),
        (1578, 934),
        (1588, 1020),
        (1600, 1111),
        (1553, 1120),
        (1460, 1104),
    ],
)
# The first stretch replaces the end of the old mill lane, including its ford.
mill_lane = world["lanes"][5]
assert mill_lane[-1] == world["roads"]["mills"][-1]
junction = mill_lane.index([1250.5, 820.1])
world["lanes"][5] = mill_lane[: junction + 1]
route(
    "valley",
    [
        mill_lane[-1],
        (1219, 806),
        (1239, 809),
        mill_lane[junction],
        (1326, 871),
        (1350, 980),
        (1386, 1081),
        (1460, 1104),
    ],
)
route(
    "quay",
    [
        (1460, 1104),
        (1460, 1140),
        (1456, 1180),
        (1382, 1214),
        (1287, 1183),
        (1190, 1104),
        (1120, 1024),
        (1070, 920),
        (1022, 816),
        (1010, 588),
    ],
)
# Capital gates follow the first outbound stretch of each radial road.
world["roads"]["quay"].reverse()
# Seven streets meet the circular plaza at its outer kerb.
# Straighten each gateway approach, then blend back to the designer line.
center = np.array(next(r["anchor"] for r in regions if r["id"] == "bluethroat"))
capital = world["capital"] = {"wall": 65, "ring": 14, "gates": []}
for name, path in world["roads"].items():
    if path[0] != center.tolist():
        continue
    line = geo.LineString(path)
    gate = np.array(line.interpolate(capital["wall"]).coords[0]) - center
    direction = gate / np.linalg.norm(gate)
    capital["gates"].append(round(float(np.arctan2(*direction[::-1])), 5))
    # Leave distant intersections exactly as surveyed.
    road = np.array(path)
    join = np.argmax(np.linalg.norm(road - center, axis=1) > capital["wall"] + 3)
    approach = (
        np.linspace(capital["ring"] + 1.6, capital["wall"], 36)[:, None] * direction
        + center
    )
    world["roads"][name] = np.vstack([approach, road[join:]]).round(2).tolist()
# Reroute the old western bypass outside the new wall.
for lane in world["lanes"]:
    for point in lane:
        dx, dy = np.array(point) - center
        if dx < 0 and np.hypot(dx, dy) < 74:
            point[0] = round(float(center[0] - np.sqrt(74**2 - dy**2)), 2)
# Derive the bridges from the *same* linework used to lay out roads.
world["bridges"] = []
for name, path in [*world["roads"].items(), *enumerate(world["lanes"])]:
    lane = isinstance(name, int)
    line = geo.LineString(path)
    for key, course in world["rivers"].items():
        bank = geo.LineString([item[:2] for item in course])
        for hit in geo.get_parts(line.intersection(bank)):
            if hit.is_empty or any(
                np.hypot(hit.x - u["x"], hit.y - u["y"]) < 12 for u in world["bridges"]
            ):
                continue
            d = line.project(hit)
            half = 9 if lane else (21 if name == "quay" and key == "millrace" else 12)
            if d < half or d > line.length - half:
                continue
            a, b = line.interpolate(d - half), line.interpolate(d + half)
            angle = np.arctan2(b.x - a.x, b.y - a.y)
            level = max(h[round(p.y / step), round(p.x / step)] for p in [a, b]) + 0.26
            # Set the approaches flush with the deck on both banks.
            approach = 6 if lane else 10
            for p in [a, b]:
                h += (level - 0.3 - h) * smooth(
                    (approach - np.hypot(x - p.x, y - p.y)) / (approach * 0.6)
                )
            world["bridges"].append(
                {
                    "x": round(hit.x, 2),
                    "y": round(hit.y, 2),
                    "angle": round(angle, 4),
                    "half": half,
                    "width": 6 if lane else 10,
                    "level": round(level, 2),
                }
            )
print("Crossings", len(world["bridges"]))
# Street plans. The entrance, lay of the main lane and side tracks vary by hamlet.
wards = [
    ("bindery", (286, 326), 42, (301, 391)),
    ("bindery", (221, 403), 45, (301, 391)),
    ("aviary", (130, 356), 39, (221, 403)),
    ("aviary", (307, 486), 43, (365, 431)),
    ("dispatch", (480, 506), 42, (481, 438)),
    ("bindery", (526, 340), 41, (559, 413)),
    ("dispatch", (212, 516), 40, (307, 486)),
    ("dispatch", (360, 430), 28, (421, 430)),
    ("registry", (1367, 911), 30, (1326, 871)),
    ("registry", (1465, 908), 45, (1367, 911)),
    ("sorting", (1551, 913), 34, (1578, 934)),
    ("sorting", (1626, 1044), 32, (1588, 1020)),
    ("wharf", (1394, 1182), 31, (1382, 1214)),
    ("wharf", (1322, 1149), 37, (1287, 1183)),
    ("registry", (1230, 1133), 35, (1190, 1104)),
    ("sorting", (1575, 1176), 37, (1553, 1120)),
]
# A croft lane, a fork behind the hall, an elbow and a long street
# crossing a short track. Local +X points toward the approach.
plans = [
    [[(-0.89, -0.12), (-0.43, 0.26), (0.05, 0.42), (0.5, 0.33), (0.83, 0.03)]],
    [
        [(-0.76, 0.48), (-0.28, 0.42), (0.38, 0.38), (0.71, -0.04), (0.81, -0.36)],
        [(0.71, -0.04), (0.28, -0.43), (-0.28, -0.48)],
    ],
    [[(-0.65, -0.54), (-0.55, 0.08), (-0.38, 0.42), (0.22, 0.49), (0.8, 0.19)]],
    [
        [(-0.85, -0.32), (-0.18, -0.45), (0.46, -0.38), (0.9, -0.05)],
        [(0.46, -0.38), (0.51, 0.19), (0.22, 0.78)],
    ],
]
world["wards"] = []
reserved = (np.abs(x - 311) < 87) & (y > 527) & (y < 595)
layouts = [1, 2, 0, 3, 0, 1, 2, 3, 2, 0, 3, 1, 0, 3, 1, 2]
for layout, (kind, (a, b), radius, entry) in zip(layouts, wards, strict=True):
    reserved |= np.hypot(x - a, y - b) < radius + 9
    level = np.clip(h[round(b / step), round(a / step)], 8, 27)
    mask = (
        smooth((radius + 14 - np.hypot(x - a, y - b)) / 15)
        * smooth((river - 17) / 10)
        * smooth((shore - 6) / 15)
    )
    h += (level - h) * mask
    rot = np.arctan2(entry[1] - b, entry[0] - a)
    axis = np.array([[np.cos(rot), -np.sin(rot)], [np.sin(rot), np.cos(rot)]])
    streets = []
    for control in plans[layout]:
        knots = np.array(control) * [radius, max(35, radius)]
        path = curve(knots @ axis.T + [a, b])
        streets.append(len(world["lanes"]))
        world["lanes"].append(path.round(2).tolist())
    main = np.array(world["lanes"][streets[0]])
    join = main[np.linalg.norm(main - entry, axis=1).argmin()]
    world["lanes"].append(curve([entry, join]).round(2).tolist())
    world["wards"].append(
        {
            "kind": kind,
            "center": [a, b],
            "streets": streets,
            "radius": radius,
            "plots": [],
        }
    )
# Give the two lower villages paths up to the gate, and the registry an
# approach alongside the temple steps.
world["lanes"] += [
    curve(knots).round(2).tolist()
    for knots in [
        [(301, 391), (333, 401), (360, 430), (399, 419), (421, 430)],
        [(1465, 908), (1519, 942), (1542, 1004), (1588, 1020)],
        [(1230, 1133), (1276, 1116), (1322, 1149)],
        [(221, 403), (196, 455), (212, 516)],
        [(307, 486), (384, 493), (480, 506)],
        [(130, 356), (146, 421), (196, 455)],
        [(130, 356), (115, 399), (107, 466), (153, 516), (212, 516)],
        [(286, 326), (327, 362), (338, 377), (399, 391)],
        [(212, 516), (257, 465), (301, 391)],
        [(526, 340), (496, 376), (481, 438)],
        [(1551, 913), (1519, 942), (1465, 952), (1424, 941), (1367, 911)],
        [(1230, 1133), (1284, 1167), (1322, 1149), (1394, 1182)],
        [(1575, 1176), (1600, 1111), (1626, 1044)],
    ]
]


# Link the quay to the Grimoire road and to the coast road at BlueExif.
def trade_lane(knots):
    world["lanes"].append(curve(knots).round(2).tolist())
    return len(world["lanes"]) - 1


world["port"] = {
    "berths": [267, 312, 357],
    "pierLengths": [44, 55, 66],
    "shipScales": [1.85 * size for size in (1, 1.5, 2)],
    "gateStop": next(
        i
        for i, point in enumerate(world["roads"]["summon"])
        if np.linalg.norm(point - center) > capital["wall"] + 10
    ),
    "apron": trade_lane([(242, 580), (310, 580), (376, 580)]),
    "inland": trade_lane([(376, 580), (395, 556), (422, 516), (424, 477), (421, 430)]),
    "coastal": trade_lane(
        [(395, 556), (447, 533), (492, 535), (536, 568), (588, 600), (650, 604)]
    ),
}


# Include the built waterfront in the same picking and tint masks as
# Grimoire. Leave water between slips open and the coastline unchanged.
port = world["port"]
waterfront = [
    geo.box(234, 576, 244, 640),
    geo.Point(239, 639).buffer(8),
    geo.box(241, 577, 379, 592),
]
for berth, length, scale in zip(
    port["berths"], port["pierLengths"], port["shipScales"], strict=True
):
    # The ship sits 12.5 units to port of the pier, with a yardarm
    # spanning 3.55 model units either side and a small mask feather.
    reach = 12.5 + 3.55 * scale + 1.5
    waterfront.append(geo.box(berth - reach, 589, berth + 4.7, 590 + length))
grimoire = next(r for r in regions if r["id"] == "grimoire")
grimoire["polygons"].append(points(geo.union_all(waterfront).exterior))


for key, path, point in [
    ("junction", world["lanes"][world["port"]["inland"]], [395, 556]),
    ("turn", world["roads"]["summon"], [421, 430]),
]:
    distances = np.linalg.norm(np.array(path) - point, axis=1)
    assert distances.min() < 1
    world["port"][key] = int(np.argmin(distances))

# Sailmakers and chandlers occupy the upper terrace behind the customs hall.
trade_lane([(242, 580), (241, 550), (230, 535), (212, 516)])
trade_lane([(238, 544), (278, 540), (318, 544), (361, 539), (395, 556)])
trade_lane([(335, 580), (335, 547), (347, 524), (384, 493)])
trade_lane([(290, 580), (289, 543), (297, 524), (307, 486)])


# Reserve the survey plots and the approach roads before scattering trees.
def occupied(u, v, margin=0):
    if np.hypot(u - 1010, v - 588) < 71 + margin:
        return True
    if 225 - margin < u < 398 + margin and 530 - margin < v < 596 + margin:
        return True
    if (
        570 < u < 845
        and v < 210
        and ridge_height[round(v / step), round(u / step)] > 23
    ):
        return True
    return np.hypot(u - 1460, v - 1032) < 95 + margin or any(
        np.hypot(u - a, v - b) < radius + 6 + margin for _, (a, b), radius, _ in wards
    )


for key in ["houses", "trees", "farms", "chapels", "windmills", "hedges", "parcels"]:

    def vacant(item, key=key):
        if key == "trees" and any(
            np.hypot(item[0] - c["x"], item[1] - c["y"]) < c["half"] + 6
            for c in world["bridges"]
        ):
            return False
        if key in ["hedges", "parcels"]:
            coords = item["poly"] if key == "parcels" else item
            return not any(occupied(u, v) for u, v, *_ in coords[::4])
        return not occupied(*item[:2], margin=6)

    world[key] = [item for item in world[key] if vacant(item)]

road = np.zeros(shape, bool)
for path in [*world["roads"].values(), *world["lanes"]]:
    a, b = np.rint(np.array(path) / step).astype(int).T
    road[b, a] = True
clear = nd.distance_transform_edt(~road) * step
lots = []
for ward in world["wards"]:
    a, b = ward["center"]
    for lane in ward["streets"]:
        street = geo.LineString(world["lanes"][lane])
        for side in [-1, 1]:
            d = rng.uniform(0, 5)
            while d < street.length:
                point = street.interpolate(d)
                ahead = street.interpolate(d + 1)
                angle = (
                    np.arctan2(ahead.y - point.y, ahead.x - point.x) + side * np.pi / 2
                )
                d += rng.uniform(9.8, 14)
                setback = rng.uniform(7.6, 13.4)
                u, v = (
                    point.x + setback * np.cos(angle),
                    point.y + setback * np.sin(angle),
                )
                if np.hypot(u - a, v - b) < 16 or (
                    225 < u < 398 and v > 523 and v < 596
                ):
                    continue
                if any(np.hypot(xx - u, yy - v) < 10 for xx, yy in lots):
                    continue
                row, col = round(v / step), round(u / step)
                if (
                    clear[row, col] < 5.5
                    or river[row, col] < 20
                    or shore[row, col] < 12
                ):
                    continue
                if abs(h[row, col] - h[round(b / step), round(a / step)]) > 2:
                    continue
                lots.append((u, v))
                yaw = -np.pi / 2 - angle + rng.uniform(-0.16, 0.16)
                ward["plots"].append([round(u, 2), round(v, 2), round(yaw, 3)])
# Small rear gardens give the scattered shops a shared edge along the side lanes.
gardens = []
for ward in world["wards"]:
    ward["gardens"] = []
    for u, v, yaw in ward["plots"]:
        a, b = u - 9 * np.sin(yaw), v - 9 * np.cos(yaw)
        row, col = round(b / step), round(a / step)
        if clear[row, col] < 7 or shore[row, col] < 12 or river[row, col] < 15:
            continue
        if any(np.hypot(xx - a, yy - b) < 7 for xx, yy in lots):
            continue
        if rng.random() < 0.5:
            world["trees"].append(
                [round(a, 1), round(b, 1), round(rng.uniform(1.5, 2.6), 2), 0]
            )
        elif all(np.hypot(xx - a, yy - b) > 9 for xx, yy in gardens):
            # Fence a small kitchen garden or a drying yard behind the house.
            corners = np.array([(-3.7, -3.4), (3.7, -3.4), (3.7, 3.4), (-3.7, 3.4)])
            corners = corners @ np.array(
                [[np.cos(yaw), -np.sin(yaw)], [np.sin(yaw), np.cos(yaw)]]
            ) + [a, b]
            cols, rows = np.rint(corners / step).astype(int).T
            if np.ptp(h[rows, cols]) > 0.65 or (225 < a < 398 and 522 < b < 596):
                continue
            gardens.append((a, b))
            ward["gardens"].append([round(a, 2), round(b, 2), yaw])
            world["parcels"].append(
                {
                    "poly": corners.round(2).tolist(),
                    "angle": round(np.degrees(yaw), 1),
                    "tone": 0.48,
                    "kind": 3,
                }
            )
print("Street frontages", [len(w["plots"]) for w in world["wards"]])
wood = (
    extension
    & (blend < 0.5)
    & ~reserved
    & (shore > 10)
    & (clear > 10)
    & (np.hypot(x - 399, y - 319) > 112)
    & (np.hypot(x - 1460, y - 1032) > 110)
    & (river > 18)
    & (rough + uplands / 35 > 0.85)
    & (h < 75)
)
layers[1] = byte(layers[1] * blend + (1 - blend) * (128 + 4 * distance(wood)))
# Clear narrow paths through existing woodland where new roads run.
avenue = np.zeros(shape, bool)
for name in ["summon", "verification", "quay", "valley"]:
    cols, rows = np.rint(np.array(world["roads"][name]) / step).astype(int).T
    avenue[rows, cols] = True
corridor = nd.distance_transform_edt(~avenue) * step
layers[1] = np.minimum(layers[1], byte(128 + 4 * (corridor - 8)))
world["trees"] = [
    item
    for item in world["trees"]
    if not (0 <= item[0] <= meta["W"] and 0 <= item[1] <= meta["H"])
    or corridor[round(item[1] / step), round(item[0] / step)] > 6
]
layers[1] = np.maximum(
    layers[1], byte(128 + 4 * distance((ridge_height > 16) & (clear > 5)))
)
layers[1, capital_radius < 72] = 0
for b, a in rng.integers([0, 0], shape, (19000, 2)):
    if wood[b, a]:
        world["trees"].append(
            [round(a * step, 1), round(b * step, 1), round(rng.uniform(3, 6), 2), 0]
        )

# Keep riverbanks lined and break up the open ground between villages with
# the same crop, orchard and hedgerow layers used by the old survey.
for b, a in rng.integers([0, 0], shape, (45000, 2)):
    if clear[b, a] < 9 or reserved[b, a] or shore[b, a] < 4:
        continue
    if 3 < river[b, a] < 6:
        world["reeds"].append([round(a * step, 1), round(b * step, 1)])
    if 11 < river[b, a] < 18 and rng.random() < 0.6:
        world["trees"].append(
            [round(a * step, 1), round(b * step, 1), round(rng.uniform(2, 3.8), 2), 0]
        )

arable = (
    extension
    & ~reserved
    & ~wood
    & (blend < 0.25)
    & (shore > 9)
    & (river > 14)
    & (clear > 4)
    & (h < 26)
    & (np.hypot(x - 399, y - 319) > 96)
    & (np.hypot(x - 1460, y - 1032) > 90)
)
seeds = np.column_stack(
    [u.ravel() for u in np.meshgrid(np.arange(30, 1730, 29), np.arange(200, 1340, 24))]
)
seeds = seeds + rng.uniform(-10, 10, seeds.shape)
cells = geo.voronoi_polygons(geo.MultiPoint(seeds))
for cell in cells.geoms:
    if cell.area > 1600:
        continue
    u, v = cell.centroid.coords[0]
    b, a = round(v / step), round(u / step)
    if not arable[b, a]:
        continue
    field = cell.buffer(-0.72, join_style="mitre")
    coords = np.array(field.segmentize(4).exterior.coords)
    cols, rows = np.rint(coords / step).astype(int).T
    if not np.all(arable[rows, cols]):
        continue
    poly = points(field.exterior)[:-1]
    world["parcels"].append(
        {
            "poly": poly,
            "angle": round(rough[b, a] * 26, 1),
            "tone": round(rng.uniform(0.25, 0.8), 2),
            "kind": int(rng.choice([0, 2, 3, 3, 4, 5, 6, 7])),
        }
    )
    if rng.random() < 0.56:
        world["hedges"].append(poly[:3])
    if rng.random() < 0.06:
        world["farms"].append([round(u, 1), round(v, 1), round(rng.uniform(0, 180), 1)])
print("Total fields", len(world["parcels"]))

# Restore the original mainland all the way to the eastern survey edge.
# The other margins remain ocean, excluding the unrelated land to the south.
outer = world["outer"]
size = outer["ny"], outer["nx"]
data = (root / "outer-bin").read_bytes()
count = np.prod(size)
oh = np.frombuffer(data, "<u2", count).reshape(size)
oh = oh.cumsum(0, dtype="u2").cumsum(1, dtype="u2") / meta["hScale"] - meta["hOff"]
oc = np.frombuffer(data, "u1", offset=count * 2).reshape(size).copy()
v, u = np.indices(size) * outer["t"]
u += outer["x0"]
v += outer["y0"]
sea = (u < meta["W"] - 10) | (v < -340) | (v > meta["H"])
oh[sea] = -29
oc[sea] = 0
near = (u >= 0) & (v >= 0) & (u < meta["W"] - 10) & (v <= meta["H"])
for src, dest in [(h, oh), (layers[0], oc)]:
    dest[near] = nd.map_coordinates(src, [v[near] / step, u[near] / step], order=1)

# BlueGate's approach continues across dry ground beyond the playable map.
assert oh[(u >= meta["W"]) & (v >= 490) & (v <= 530)].min() > 0
assert len(capital["gates"]) == 7
for side in ("bluetriage", "bluemask"):
    boundary = districts["bluepaper"].boundary.intersection(districts[side].boundary)
    assert boundary.length > 500
    assert max(segment.length for segment in geo.get_parts(boundary)) < 16
for ward in world["wards"]:
    district = (
        "grimoire"
        if ward["kind"] in ("aviary", "bindery", "dispatch")
        else "bluetriage"
    )
    assert districts[district].contains(geo.Point(ward["center"]))
for berth in world["port"]["berths"]:
    assert polygon(grimoire["polygons"][-1]).contains(geo.Point(berth, 617))
    assert polygon(grimoire["polygons"][-1]).contains(geo.Point(berth - 12.5, 623))
    assert shore[round(580 / step), round(berth / step)] > 0
    assert shore[round(623 / step), round((berth - 12.5) / step)] < -15
    assert h[round(623 / step), round((berth - 12.5) / step)] < -2
# The ocean drops to -0.24 at low tide. Keep the shipping channel submerged.
assert h[(x < 431) & (y > 610) & (y < 780) & (shore < -5)].max() < -0.25
for island in world["islands"].values():
    assert polygon(island).bounds[1] > 800 and not polygon(island).intersects(mainland)
assert all(
    h[round(v / step), round(u / step)] > 26
    for u, v in zip(x.ravel(), ridge_y.ravel(), strict=True)
    if 594 < u < 847
)
assert all(
    shore[round(v / step), round(u / step)] > 0
    for key in ("inland", "coastal", "apron")
    for u, v in world["lanes"][world["port"][key]]
)
assert len(world["bridges"]) == 13
assert all(len(w["plots"]) >= 3 for w in world["wards"])
assert districts["bluegate"].equals(original["bluegate"])
for first, second in [("grimoire", "bluethroat"), ("bluetriage", "bluegate")]:
    assert (
        districts[first].boundary.intersection(districts[second].boundary).length > 10
    )
footprints = {}
for region in regions:
    polys = [geo.Polygon(ring) for ring in region["polygons"]]
    assert any(p.contains(geo.Point(region["anchor"])) for p in polys)
    footprints[region["id"]] = geo.union_all([p.buffer(0) for p in polys])
# Check the exported picking masks at low tide, allowing for rounding to
# hundredths. Only the mainland continuing east past BlueGate is unclaimed.
assert h[~land].max() < -0.24
coverage = geo.union_all(list(footprints.values()))
assert abs(sum(p.area for p in footprints.values()) - coverage.area) < 0.01
for gap in geo.get_parts(mainland.difference(coverage.buffer(0.01))):
    assert gap.bounds[0] > districts["bluegate"].bounds[0] and gap.intersects(
        mainland.boundary
    )
for key, island in world["islands"].items():
    owner = "bluemask" if key == "holm" else "blueexif"
    assert footprints[owner].covers(polygon(island))
areas = {key: p.area for key, p in footprints.items()}
for name, share in [("grimoire", 0.18), ("bluetriage", 0.15)]:
    assert abs(areas[name] / sum(areas.values()) - share) < 0.01
    assert (
        min(
            shore[round(v / step), round(u / step)]
            for u, v in world["roads"][
                "summon" if name == "grimoire" else "verification"
            ]
        )
        > 0
    )
print(
    "Territory shares",
    {key: round(area * 100 / sum(areas.values()), 2) for key, area in areas.items()},
)

(root / "world-json").write_text(json.dumps(world, separators=(",", ":")))
(root / "height-bin").write_bytes(height_bytes(h))
(root / "layers-bin").write_bytes(layers.tobytes())
(root / "outer-bin").write_bytes(height_bytes(oh) + oc.tobytes())
