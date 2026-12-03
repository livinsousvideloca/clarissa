# Prints

Every 3D-printed part of the Clarissa build. Grams, hours and materials are kept in `../data.js` (`PRINTS`), and the full table is in [docs/hardware-plan.md](../../docs/hardware-plan.md).

## What gets printed and what gets bought

- **Bought:** the rack frame and the Studio's 0.5U heavy-duty shelf, because they carry the load. So are the switch, the bridge, cables, keystone couplers and M6 cage nuts.
- **Printed:** blank and art panels, the keystone patch panel, device mounts for the switch and for the bridge + Jetson, the pass-through panel, D-rings, the laptop dock, cable label tabs and under-desk clips.

## Library printers

- A 10-inch rack panel is 254 mm wide, so it fits in one piece only on a 256 mm bed (Bambu A1 / P1S). On a 250 × 210 bed (Prusa MK4) or a 220 mm bed, print the split version and screw each half to the rails.
- Use PETG for anything that holds a device or a cable (mounts, shelves, dock, clips). PLA is fine for blank and art panels.
- Test-fit first: print one 1U blank at low infill and try it on the T1 Plus rails before printing the rest.

## Community designs (linked, not copied)

| Part | Source | Notes |
|---|---|---|
| 1U / 2U blank panels (nameplate, window, doodle) | [MakerWorld: Server/Network Rack, 10 inch](https://makerworld.com/en/models/1071483-server-network-rack-10-inch) | Solid blanks; the kit vinyl or a two-colour print goes on top |
| Keystone patch panel, 1U, 10 ports | [Printables: 10-inch keystone patch panel](https://www.printables.com/model/1088263-10-inch-keystone-patchpanel-x10-ports) | Has a reinforced v1.1; print without supports |
| Switch mount, bridge + Jetson shelf | [MakerWorld: fully parametric device rack mount](https://makerworld.com/en/models/1488064-fully-parametric-server-network-device-rack-mount) | Enter each device's measured size |
| Parametric keystone panel (alternative) | [MakerWorld: parametric keystone patch panel](https://makerworld.com/en/models/3150622) | 10" or 19", any number of U |

Licences vary by listing and were not checked. Read each page before printing or sharing.

## Custom parts (`cad/`)

Modelled in [`cad/`](cad/README.md) as build123d scripts, with STL, STEP and preview images. They fit a 220 × 220 bed and need no supports:

- 3-slot laptop dock: one piece, 150 × 120 mm. **Measure the Dell first.** The bay is sized from Dell's listed 16.99 mm.
- Cable label clips for slim Cat6 and USB-C, holding the kit's 34 × 11 mm tabs.
- Studio shelf brush-lip strip. **Measure the shelf's sheet thickness first.**

Not modelled yet: under-desk cable clips, clip-on D-rings and the 0.5U pass-through panel.
