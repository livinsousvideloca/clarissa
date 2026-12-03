# Custom printed parts (parametric CAD)

The three custom parts for the Clarissa rack build. Each part is a build123d Python script for
[text-to-cad](https://github.com/earthtojake/text-to-cad) (`cad` 0.11.22), with STL (to slice), STEP (to
edit in other CAD) and a preview PNG. Community designs we print as-is are listed in
[`../README.md`](../README.md).

All parts fit a **220 × 220 mm bed**, the smallest library printer you're likely to get. All three
passed `cad model dfm --process printing --technology fdm`: no overhangs, no supports, every wall at
least 1 mm.

| Part | STL | Material | Bed footprint | Print orientation | ~Grams | ~Print time |
|---|---|---|---|---|---|---|
| 3-slot laptop dock | [`stl/laptop_dock.stl`](stl/laptop_dock.stl) | PETG | 150 × 120 × 67 mm | Base down, as exported | ~165 g | 6–14 h |
| Cable label clip, Cat6 slim (3.8 mm) | [`stl/label_clip_cat6.stl`](stl/label_clip_cat6.stl) | PETG | 38 × 20 × 6 mm | Flag flat on the bed, clips facing up, as exported | ~1.3 g each | ~6–10 min each |
| Cable label clip, USB-C (4.0 mm) | [`stl/label_clip_usbc.stl`](stl/label_clip_usbc.stl) | PETG | 38 × 20 × 6 mm | Same as the Cat6 clip | ~1.3 g each | ~6–10 min each |
| Shelf brush-lip strip | [`stl/shelf_lip.stl`](stl/shelf_lip.stl) | PETG | 212 × 12 × 10 mm | Lying on its back spine, jaws up, as exported. Turn it 45° on the bed if the skirt won't fit | ~18 g | 1–1.5 h |

Grams and times come from [`estimate.py`](estimate.py): 3 walls, 15 % infill, 0.2 mm layers. The
short time is for a Bambu-class printer (~30 g/h). The long time is for an older i3-class printer
(~12 g/h). Check the slicer's numbers before you book a library slot. If the dock's slot is too
short, 10 % gyroid infill saves about 2 hours.

Slicer settings for all parts: PETG, 0.4 mm nozzle, 0.2 mm layers, 3 perimeters. Use a brim only on
the shelf strip, since a 212 mm part is long enough to lift at the ends.

## 1. Three-slot vertical laptop dock

![laptop dock](png/laptop_dock.png)

The laptops stand on their long edge, with the bays left to right as seen from the front:

| Bay | Laptop | Published thickness | Bay width (+2 mm) |
|---|---|---|---|
| 1 | 2019 16" MacBook Pro (Intel) | 16.2 mm | 18.2 mm |
| 2 | Dell 16 Plus (DB16250) | 16.99 mm (Dell's listed height) | 19.0 mm |
| 3 | MacBook Air M2 13" (reserved) | 11.3 mm | 13.3 mm |

- **Slots** are 60 mm deep, with 6 mm dividers that run 100 mm front to back. The top edge of each
  divider has a 2.5 mm chamfer so a laptop drops in easily, and the root has a 2 mm fillet for
  strength. The fillet is kept small so the laptop's edge sits on the floor, not on the fillet.
- **Cable pass-through:** each bay has a groove in its floor, about 10 mm wide and 3.5 mm deep. It
  starts 35 mm in from the back of the dividers and runs out the back edge of the base. A USB-C power
  cable and an Ethernet cable plugged into the laptop's side drop into it and exit at the rear. The
  Air's groove is narrower (9.3 mm), which fits a cable but not a plug.
- **Weight:** the base is 150 mm wide, so it is hard to tip sideways with three ~2 kg laptops. Each
  laptop is self-stable along its own length. The four **top-open ballast pockets** (26.5 mm × 4.5 mm)
  each take a 1" steel fender washer, or BBs held in with hot glue. They are open on top so the print
  needs no bridging. Add four stick-on rubber feet underneath.
- **One piece.** It fits the 220 bed, so it doesn't need bolting together.
- **Tune it** in [`laptop_dock.py`](laptop_dock.py): each laptop's thickness, `clearance`, `divider`,
  `slot_depth`, `divider_length`, and the base size and thickness. If the Dell's rubber feet make it
  bind, set `clearance` to 2.5. The Dell figure is Dell's own published spec. A review site lists
  14.1–15.6 mm, so measure the real laptop when it arrives.

## 2. Cable-end label tab clip

![label clip](png/label_clip_cat6.png)

- The flag is 38 × 15 × 1.6 mm, with a 34.6 × 11.6 × 0.4 mm recess sized for a **34 × 11 mm
  adhesive write-on label**.
- Two 6 mm C-clips sit along one long edge. The bore is the cable diameter plus `fit` (−0.1 mm, so
  the clip grips). The opening is 75 % of the cable diameter, and the cable presses down into the
  clip.
- There are two variants in [`cable_label_clip.py`](cable_label_clip.py): `label_clip_cat6` (3.8 mm)
  and `label_clip_usbc` (4.0 mm). For another cable, copy one `@model` line and change the diameter.
- Print a strip of 10–20 at a time. If a clip is too tight or too loose on your printer, change `fit`
  by ±0.1 mm. `clip_wall` (1.4 mm) sets the snap force.

## 3. Brush-lip strip for the Mac Studio shelf

![shelf lip](png/shelf_lip.png) ![cross-section](png/shelf_lip_end.png)

- It clips onto the **back edge** of the 0.5U shelf in the RackMate T1 Plus. It is 212 mm long, matching
  the usable shelf width.
- A U-clip grips the shelf sheet. Its jaw gap is the shelf thickness − 0.15 mm, and the bottom jaw
  has a 1 mm lead-in chamfer. An **8 mm lip** stands above the shelf top. Six 8 × 4 mm notches let
  air and a thin cable pass behind it.
- **Intake:** the top jaw reaches only 8 mm onto the shelf: 5 mm in front of the lip, and 1.6 mm
  thick. The Studio's bottom intake is a ring well inside its 197 mm footprint, so nothing sits under
  the intake.
- **Measure the shelf sheet first.** `shelf_thickness` defaults to 2.0 mm, a guess, in
  [`shelf_lip.py`](shelf_lip.py).
- **Which way it stops:** a lip on the back edge stops the Studio sliding off the **back**, for
  example while you push in cables. The brief said it should stop the Studio sliding forward. If you
  need a forward stop, clip a second strip onto the front edge. The same STL works if both edges are
  plain sheet.
- `shelf_lip` is the installed pose and `shelf_lip_print` is the print pose. The STL is in the print
  pose.

## Rebuilding

```bash
uv tool install cad          # once; or see https://github.com/earthtojake/text-to-cad
cad server start
cad run laptop_dock.py       # also cable_label_clip.py, shelf_lip.py
cad run estimate.py          # grams / time table
cad model export <id> stl/laptop_dock.stl step/laptop_dock.step   # the id is printed by cad run
cad model dfm <id> --process printing --technology fdm --build-volume 220x220x250
```

Each script's docstring has its check command. Parameters are declared with `model.param` at the top
of each script, so you can also change them in the cad viewer.
