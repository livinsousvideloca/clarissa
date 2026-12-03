"""Rough filament and time estimate for each printable part (PETG, 0.4 nozzle,
0.2 layers, 3 walls / 4 top-bottom ~1.2 mm shell, 15% infill). A slicer is
the real answer; this is for planning library print slots."""

from laptop_dock import laptop_dock
from cable_label_clip import label_clip_cat6, label_clip_usbc
from shelf_lip import shelf_lip_print

PETG = 1.27  # g/cm^3
SHELL = 1.2  # mm
INFILL = 0.15
G_PER_H = 12.0  # conservative for a library i3-class printer at 0.2 mm


def estimate(name, handle):
    s = handle.shape
    v, a = s.volume, s.area
    shell = min(v, a * SHELL)
    grams = PETG * (shell + INFILL * (v - shell)) / 1000
    bb = s.bounding_box()
    print(f"{name}: {bb.size.X:.0f} x {bb.size.Y:.0f} x {bb.size.Z:.0f} mm, solid {v/1000:.1f} cm3, ~{grams:.0f} g, ~{grams/G_PER_H:.1f} h")


if __name__ == "__main__":
    for n, h in [("laptop_dock", laptop_dock()), ("label_clip_cat6", label_clip_cat6()),
                 ("label_clip_usbc", label_clip_usbc()), ("shelf_lip_print", shelf_lip_print())]:
        estimate(n, h)
