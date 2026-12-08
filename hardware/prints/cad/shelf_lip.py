"""Brush-lip strip for the back edge of the Mac Studio's 0.5U shelf
(DeskPi RackMate T1 Plus, 10" rack, 212 mm usable shelf width). PETG, FDM.

A U-clip grips the shelf's back edge; an 8 mm upright lip stands on the
shelf top so the Studio cannot slide over that edge. The top jaw reaches 8 mm
onto the shelf (5 mm past the lip, 1.6 mm thick), so it stays clear of the
Studio's bottom intake (a ring well inboard of the 197 mm footprint). Notches in the lip let air and a
thin cable pass behind.

`shelf_lip` is the installed pose (shelf top at z=0, shelf back edge at
y=0, shelf runs toward -y). `shelf_lip_print` is the same part turned to
print: lying on its back spine, so neither jaw overhangs.

MEASURE the shelf sheet thickness before printing (default 2.0 mm).

Check: cad model dfm "$ID" --process printing --technology fdm --build-volume 220x220x250
"""

import build123d as bd
from bd_materials import plastics
from bd_materials.processes import fdm
from cad import model

LENGTH = model.param("length", 212.0, min=50, max=216, unit="mm")
SHELF_T = model.param("shelf_thickness", 2.0, min=0.8, max=5, unit="mm")
GRIP = model.param("grip", 0.15, min=0, max=0.5, unit="mm")  # jaw gap = shelf - grip
LIP_H = model.param("lip_height", 8.0, min=4, max=20, unit="mm")
LIP_T = model.param("lip_thickness", 3.0, min=1.6, max=6, unit="mm")
JAW_REACH = model.param("jaw_reach", 8.0, min=4, max=15, unit="mm")  # how far jaws reach onto the shelf
TOP_JAW_T = 1.6
BOT_JAW_T = 2.0
SPINE_T = 2.0
NOTCHES = model.param("notches", 6, min=0, max=12)
NOTCH_W = 8.0
NOTCH_D = 4.0


def lip_body():
    gap = SHELF_T - GRIP
    a = (bd.Align.CENTER, bd.Align.MAX, bd.Align.MIN)  # y MAX at the given y
    # upright lip on the shelf top, back face flush with the shelf edge
    body = bd.Pos(0, 0, 0) * bd.Box(LENGTH, LIP_T, LIP_H, align=a)
    # top jaw: thin, reaches a little past the lip onto the shelf
    body += bd.Pos(0, 0, 0) * bd.Box(LENGTH, JAW_REACH, TOP_JAW_T, align=a)
    # spine down the back of the shelf edge
    body += bd.Pos(0, SPINE_T, -gap - BOT_JAW_T) * bd.Box(LENGTH, SPINE_T, gap + BOT_JAW_T + LIP_H, align=a)
    # bottom jaw under the shelf
    body += bd.Pos(0, 0, -gap - BOT_JAW_T) * bd.Box(LENGTH, JAW_REACH, BOT_JAW_T, align=a)
    # lead-in on the bottom jaw's tip so it slides on
    tip = body.edges().filter_by(bd.Axis.X).filter_by_position(bd.Axis.Y, -JAW_REACH - 0.01, -JAW_REACH + 0.01)
    tip = tip.filter_by_position(bd.Axis.Z, -gap - 0.01, -gap + 0.01)
    body = bd.chamfer(tip, length=1.0)
    # air / cable notches in the lip
    if NOTCHES:
        pitch = LENGTH / NOTCHES
        for i in range(NOTCHES):
            x = -LENGTH / 2 + pitch * (i + 0.5)
            body -= bd.Pos(x, SPINE_T + 1, LIP_H - NOTCH_D) * bd.Box(
                NOTCH_W, LIP_T + SPINE_T + 2, NOTCH_D + 1, align=a
            )
    body = bd.fillet(body.edges().filter_by(bd.Axis.Y).filter_by_position(bd.Axis.X, LENGTH / 2 - 0.01, LENGTH / 2 + 0.01)
                     .filter_by_position(bd.Axis.Z, LIP_H - 0.01, LIP_H + 0.01), radius=1.0)
    body.material = plastics.petg(process=fdm(layer_height_mm=0.2))
    return body


@model
def shelf_lip():
    body = lip_body()
    body.label = "shelf_lip"
    body.color = "#2f2f33"
    return body


@model
def shelf_lip_print():
    body = bd.Rot(-90, 0, 0) * lip_body()  # back of the spine onto the bed
    bb = body.bounding_box()
    body = bd.Pos(-bb.center().X, -bb.center().Y, -bb.min.Z) * body
    body.label = "shelf_lip"
    body.color = "#2f2f33"
    bb = body.bounding_box()
    assert bb.size.X <= 216 and bb.size.Y <= 220, "fits a 220 bed with a little margin"
    return body


if __name__ == "__main__":
    shelf_lip()
    shelf_lip_print()
