# Clarissa hardware

The physical build: an 8U DeskPi RackMate T1 Plus above the UPS (a 4U T0 Plus stacks on top in spring), a printed laptop dock and cable plan.

```bash
node hardware/build.js
```

- `data.js` holds the rack units, port map, power, parts list, prints and assembly steps. Edit it, not the outputs.
- `build.js` checks that each rack's units fill it exactly (8U base, 4U top), then writes `clarissa-build.html` (the mockup page, published as an artifact) and `../docs/hardware-plan.md`.
- `prints/` lists every 3D print and where it comes from. Custom parts go in `prints/cad/`.

Drawings are in millimetres, except the desk plan, which is in inches. The panel art follows `Designs/clarissa-kit 3` (Quadra Darling).
