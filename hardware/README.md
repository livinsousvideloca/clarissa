# Clarissa hardware

The physical build: a 12U DeskPi RackMate T2 above the UPS, a printed laptop dock and cable plan.

```bash
node hardware/build.js
```

- `data.js` holds the rack units, port map, power, parts list, prints and assembly steps. Edit it, not the outputs.
- `build.js` checks that the units add up to exactly 12U, then writes `clarissa-build.html` (the mockup page, published as an artifact) and `../docs/hardware-plan.md`.
- `prints/` lists every 3D print and where it comes from. Custom parts go in `prints/cad/`.

Drawings are in millimetres, except the desk plan, which is in inches. The panel art follows `Designs/clarissa-kit 3` (Quadra Darling).
