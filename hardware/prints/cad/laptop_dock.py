"""Clarissa 3-slot vertical laptop dock (PETG, FDM).

Laptops stand on their long edge; each bay is the published thickness plus
clearance. One piece, 150 x 120 mm footprint: fits a 220 x 220 bed, printed
base-down as modelled. Top-open pockets in the base wings take 1" steel
washers (or BBs + glue) as ballast.

Check: cad model dfm "$ID" --process printing --technology fdm --build-volume 220x220x250
"""

import build123d as bd
from bd_materials import plastics
from bd_materials.processes import fdm
from cad import model

# Published thicknesses (mm)
MBP16 = model.param("mbp16_2019", 16.2, min=5, max=30, unit="mm")  # 2019 16" MacBook Pro (Intel)
DELL16 = model.param("dell16_plus", 16.99, min=5, max=30, unit="mm")  # Dell 16 Plus DB16250, Dell spec
AIR13 = model.param("air13_m2", 11.3, min=5, max=30, unit="mm")  # MacBook Air M2 13" (reserved)
CLEAR = model.param("clearance", 2.0, min=0.5, max=5, unit="mm")

WALL = model.param("divider", 6.0, min=4, max=15, unit="mm")
DEPTH = model.param("slot_depth", 60.0, min=30, max=90, unit="mm")
DIV_LEN = model.param("divider_length", 100.0, min=60, max=200, unit="mm")
BASE_X = model.param("base_width", 150.0, min=100, max=215, unit="mm")
BASE_Y = model.param("base_depth", 120.0, min=100, max=215, unit="mm")
BASE_T = model.param("base_thickness", 7.0, min=5, max=15, unit="mm")
LEAD_IN = 2.5  # chamfer on divider tops so a laptop drops in easily
GROOVE_D = 3.5  # cable groove depth
GROOVE_L = 35.0  # groove reaches this far forward from the divider back edge
POCKET_D = 26.5  # 1" (25.4 mm) washer + clearance
POCKET_DEPTH = 4.5  # leaves a 2.5 mm floor

ROOT_FILLET = 2.0  # fillet where each divider meets the base


def dock_body(slots, wall, depth, div_len, base_x, base_y, base_t):
    core_x = sum(slots) + wall * (len(slots) + 1)
    assert core_x + 2 * (POCKET_D + 4) <= base_x, "base too narrow for ballast pockets"
    top = base_t + depth

    base = bd.Box(base_x, base_y, base_t, align=(bd.Align.CENTER, bd.Align.CENTER, bd.Align.MIN))
    base = bd.fillet(base.edges().filter_by(bd.Axis.Z), radius=10)

    block = bd.Pos(0, 0, base_t) * bd.Box(
        core_x, div_len, depth, align=(bd.Align.CENTER, bd.Align.CENTER, bd.Align.MIN)
    )
    body = base + block

    # bays
    x = -core_x / 2 + wall
    centers = []
    for w in slots:
        cx = x + w / 2
        centers.append((cx, w))
        body -= bd.Pos(cx, 0, base_t) * bd.Box(
            w, div_len + 2, depth + 1, align=(bd.Align.CENTER, bd.Align.CENTER, bd.Align.MIN)
        )
        x += w + wall

    # root fillets where dividers meet the bay floors / base top (concave edges along Y)
    root = body.edges().filter_by(bd.Axis.Y).filter_by_position(bd.Axis.Z, base_t - 0.01, base_t + 0.01)
    body = bd.fillet(root, radius=ROOT_FILLET)

    # lead-in chamfers on every divider top edge running along Y
    top_edges = body.edges().filter_by(bd.Axis.Y).filter_by_position(bd.Axis.Z, top - 0.01, top + 0.01)
    body = bd.chamfer(top_edges, length=LEAD_IN)

    # cable groove at the back of each bay, out through the back edge of the base
    for cx, w in centers:
        gw = min(w - 4, 10)
        y0 = div_len / 2 - GROOVE_L
        body -= bd.Pos(cx, y0, base_t - GROOVE_D) * bd.Box(
            gw, base_y, GROOVE_D + 1, align=(bd.Align.CENTER, bd.Align.MIN, bd.Align.MIN)
        )

    # ballast pockets, open on top (no bridging), in the base wings
    px = core_x / 2 + (base_x / 2 - core_x / 2) / 2
    for sx in (-1, 1):
        for sy in (-1, 1):
            body -= bd.Pos(sx * px, sy * base_y * 0.3, base_t - POCKET_DEPTH) * bd.Cylinder(
                POCKET_D / 2, POCKET_DEPTH + 1, align=(bd.Align.CENTER, bd.Align.CENTER, bd.Align.MIN)
            )

    body.label = "laptop_dock"
    body.color = "#3b6e8f"
    body.material = plastics.petg(process=fdm(layer_height_mm=0.2))

    bb = body.bounding_box()
    assert bb.size.X <= 220 and bb.size.Y <= 220, "must fit a 220 x 220 bed"
    return body


@model
def laptop_dock():
    slots = (MBP16 + CLEAR, DELL16 + CLEAR, AIR13 + CLEAR)
    return dock_body(slots, WALL, DEPTH, DIV_LEN, BASE_X, BASE_Y, BASE_T)


if __name__ == "__main__":
    laptop_dock()
