"""Cable-end label tab clip (PETG, FDM).

A flat flag holding a 34 x 11 mm write-on label (shallow recess for an
adhesive label) with two C-clips along one edge that snap onto a cable.
Printed as modelled: flag flat on the bed, clip axes horizontal, C openings
facing up (no supports).

Variants: cat6 slim (3.8 mm) and USB-C (4.0 mm). For another cable, copy a
@model and change the diameter.

Check: cad model dfm "$ID" --process printing --technology fdm
"""

import build123d as bd
from bd_materials import plastics
from bd_materials.processes import fdm
from cad import model

LABEL_W = model.param("label_width", 34.0, min=10, max=80, unit="mm")
LABEL_H = model.param("label_height", 11.0, min=5, max=30, unit="mm")
LABEL_RECESS = 0.4  # 2 layers at 0.2 mm
FLAG_T = model.param("flag_thickness", 1.6, min=1.2, max=3, unit="mm")
MARGIN = 2.0  # flag border around the label
CLIP_WALL = model.param("clip_wall", 1.4, min=1.0, max=2.5, unit="mm")
CLIP_LEN = model.param("clip_length", 6.0, min=3, max=15, unit="mm")
FIT = model.param("fit", -0.1, min=-0.4, max=0.4, unit="mm")  # bore = cable + fit (negative grips)
OPENING = 0.75  # C opening as a fraction of the cable diameter


def label_clip_body(cable_d, name):
    ri = (cable_d + FIT) / 2
    ro = ri + CLIP_WALL
    flag_x = LABEL_W + 2 * MARGIN
    flag_y = LABEL_H + 2 * MARGIN

    # flag: y from 0 to flag_y, on the bed
    flag = bd.Box(flag_x, flag_y, FLAG_T, align=(bd.Align.CENTER, bd.Align.MIN, bd.Align.MIN))
    flag = bd.fillet(flag.edges().filter_by(bd.Axis.Z).filter_by_position(bd.Axis.Y, 1, flag_y + 1), radius=2)
    flag -= bd.Pos(0, flag_y / 2, FLAG_T - LABEL_RECESS) * bd.Box(
        LABEL_W + 0.6, LABEL_H + 0.6, 1, align=(bd.Align.CENTER, bd.Align.CENTER, bd.Align.MIN)
    )

    # C-clips: axis along X, resting on the bed, overlapping the flag edge by one wall
    cy = -ro + CLIP_WALL
    body = flag
    for sx in (-1, 1):
        x = sx * (flag_x / 2 - CLIP_LEN / 2)
        ring = bd.Pos(x, cy, ro) * bd.Rot(0, 90, 0) * (
            bd.Cylinder(ro, CLIP_LEN) - bd.Cylinder(ri, CLIP_LEN + 1)
        )
        # opening straight up: the cable presses down into the clip
        gap = OPENING * cable_d
        ring -= bd.Pos(x, cy, 2 * ro) * bd.Box(CLIP_LEN + 1, gap, 2 * ro)
        body += ring
    # web joining flag edge to clip bottoms between the clips
    body += bd.Pos(0, cy, 0) * bd.Box(flag_x, -cy + 0.01, FLAG_T, align=(bd.Align.CENTER, bd.Align.MIN, bd.Align.MIN))
    # keep the bore clear of the web
    body -= bd.Pos(0, cy, ro) * bd.Rot(0, 90, 0) * bd.Cylinder(ri, flag_x + 2)

    body.label = name
    body.color = "#e0a030"
    body.material = plastics.petg(process=fdm(layer_height_mm=0.2))
    return body


@model
def label_clip_cat6():
    return label_clip_body(3.8, "label_clip_cat6")


@model
def label_clip_usbc():
    return label_clip_body(4.0, "label_clip_usbc")


if __name__ == "__main__":
    label_clip_cat6()
    label_clip_usbc()
