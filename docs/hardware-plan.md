# Clarissa hardware plan

Generated from `hardware/data.js` by `node hardware/build.js`; edit the data, not this file. Prices checked 2026-12-02.

**Summary:** a 12U DeskPi RackMate T2 on the right end of the L-desk, directly above the CP1350PFCLCD UPS on the CPU shelf, holds every always-on node. The laptops (Intel MBP headless, Dell, Air later) stand in a printed 3-slot dock in the window corner. Buy now about $404–478; print about 679 g (43 h) at the library; later about $999–1149 (NAS + Jetson).

## Rack units (top down)

| U | Unit | Source | Note |
| --- | --- | --- | --- |
| 12–12 | CLARISSA nameplate | print | Two-colour print, or plain print + kit vinyl |
| 10–11 | AI HOMELAB window panel | print | Solid blank; swap for a vented one if temps climb |
| 9–9 | Keystone patch panel | print | Device runs land at the back; 0.15 m rainbow patches to the switch at the front |
| 8–8 | 2.5G switch on a printed mount | buy | 8 × 2.5G + 1 × 10G SFP+ |
| 7–7 | Spare 1U, doodle blank | print | Free slot for the next node |
| 6–6 | Wi-Fi bridge + Jetson shelf | print | Opal bridge now; Jetson Orin Nano Super joins in May |
| 3.5–5 | Mac Studio on 0.5U heavy-duty shelf | buy | Bought shelf: 25 kg rating; intake underneath, exhaust out the back |
| 1.5–2.5 | 2U mini NAS | later | N100-class board + 4 × 2.5" SSD in a printed cage |
| 1–0.5 | Pass-through panel | print | Power cords from the UPS enter here |

## Port map

Patch jack n goes to switch port Pn with a 0.15 m patch of the same colour.

| Port | Colour | Goes to | Rear run |
| --- | --- | --- | --- |
| P1 | green | Mac Studio (10GbE port, links at 2.5G) | 0.5 m slim, rear |
| P2 | yellow | NAS (later) | 0.5 m slim, rear |
| P3 | orange | Jetson Orin Nano Super (later) | 0.5 m slim, rear |
| P4 | red | Opal Wi-Fi bridge, uplink to the house | 0.5 m slim, rear |
| P5 | purple | Intel MacBook Pro, headless (dock slot 1) | 2 m flat + USB-C adapter |
| P6 | purple | Dell 16 Plus (dock slot 2) | 2 m flat + USB-C adapter |
| P7 | purple | MacBook Air dock (from March) | 2 m flat to the dock |
| P8 | blue | Bench jack (ArmPi, visitors) | existing cable |
| SFP+ | blue | Future 10G link (Studio or NAS) | needs a module |

## Power (UPS outlets)

| Device | Outlet | Peak W | Note |
| --- | --- | ---: | --- |
| Mac Studio | Battery | 200 | 7 W idle, ~100 W running qwen3:8b |
| Switch | Battery | 12 | 12 V brick |
| Opal bridge | Battery | 6 | USB-C 5 V |
| NAS (later) | Battery | 30 | picoPSU brick |
| Jetson (later) | Battery | 25 | 19 V brick, Super mode |
| Spare | Battery |  | keep one free |
| Monitor PA278QV | Surge | 30 |  |
| Laptop chargers ×3 | Surge |  | not counted: they run on battery |

Worst case on battery: 273 W of 880 W. No power strip goes into the UPS.

## Buy now ($404–478)

| Item | Qty | Price | Status | Note |
| --- | ---: | ---: | --- | --- |
| [DeskPi RackMate T2, 12U 10" frame](https://52pi.com/products/deskpi-rackmate-10-inch-12u-server-cabinet-t2-rackmount-for-network-servers-audio-and-video-equipment) | 1 | $149–159 | Listed | $149 at 52Pi; $199.99 on Newegg |
| [52Pi 0.5U heavy-duty rack shelf (Studio)](https://www.newegg.com/52pi-0-5u-high-duty-rack-shelf/p/2BA-01UE-00022) | 1 | $28 | Listed | Rated 25 kg; Newegg brand store |
| [Unmanaged switch, 8 × 2.5G + 1 × 10G SFP+](https://www.newegg.com/yulinca-8x2-5g-1x10g-sfp-unmanaged/p/0XP-06PV-001X4) | 1 | $83–91 | Listed | YuLinca / Binardat class; body must be ≤ 210 mm wide |
| [GL.iNet Opal (GL-SFT1200) as Wi-Fi bridge](https://store-us.gl-inet.com/collections/us-local-free-shipping/products/united-states-opal-gl-sft1200-gigabit-wireless-router-dual-band-openwrt-ipv6-tor) | 1 | $40 | Listed | Repeater mode; LAN port feeds the switch |
| Slim Cat6 patch cables, 0.15 m, rainbow colours | 8 | $14–20 | Estimate | Front patches: green, yellow, orange, red, 3 purple, blue |
| Slim Cat6, 0.5 m (rear device runs) | 4 | $8–12 | Estimate | Studio, NAS, Jetson, bridge |
| Flat Cat6, 2 m (patch panel → laptop dock) | 3 | $12–18 | Estimate | Purple if available |
| Cat6 keystone couplers, 10-pack | 1 | $8–12 | Estimate | Pass-through, no punch-down tool needed |
| USB-C to Gigabit Ethernet adapter | 2 | $20–28 | Estimate | Intel MBP and Dell have no RJ45 |
| M6 cage nuts + screws, 20-pack | 1 | $6–10 | Estimate | For the printed panels |
| Hook-and-loop cable ties, roll | 1 | $6–10 | Estimate | No zip ties |
| Filament or library print fees (~700 g) | 1 | $30–50 | Estimate | Platinum-grey PLA + PETG; libraries charge per gram |

## Later ($999–1149)

| Item | Qty | Price | Status | Note |
| --- | ---: | ---: | --- | --- |
| NAS board, N100/N150 mini-ITX, 6 × SATA | 1 | $130–180 | Estimate | Spring, with the NAS phase |
| 2 TB SATA SSD | 4 | $400–480 | Estimate | 4 × 1 TB halves this |
| 16 GB SO-DIMM + picoPSU kit | 1 | $70–90 | Estimate |  |
| Jetson Orin Nano Super Developer Kit | 1 | $399 | Listed | List price since July 2026; May in the plan |

## Prints

See [hardware/prints/README.md](../hardware/prints/README.md) for sources and bed notes.

| Part | Material | g | h | Bed | Phase |
| --- | --- | ---: | ---: | --- | --- |
| [CLARISSA nameplate, 1U solid blank](https://makerworld.com/en/models/1071483-server-network-rack-10-inch) | PLA platinum + black | 45 | 3 | 256 one-piece / split | now |
| [AI HOMELAB window, 2U solid blank](https://makerworld.com/en/models/1071483-server-network-rack-10-inch) | PLA platinum | 90 | 5 | 256 one-piece / split | now |
| [Doodle blank, 1U](https://makerworld.com/en/models/1071483-server-network-rack-10-inch) | PLA black | 45 | 3 | 256 one-piece / split | now |
| [Keystone patch panel, 1U, 10 ports](https://www.printables.com/model/1088263-10-inch-keystone-patchpanel-x10-ports) | PETG | 60 | 4 | 256 | now |
| [Switch mount, 1U](https://makerworld.com/en/models/1488064-fully-parametric-server-network-device-rack-mount) | PETG | 70 | 4 | 256 | now |
| [Bridge + Jetson shelf, 1U](https://makerworld.com/en/models/1488064-fully-parametric-server-network-device-rack-mount) | PETG | 80 | 5 | 256 | now |
| Pass-through panel, 0.5U | PETG | 25 | 1.5 | 256 / split | now |
| Clip-on D-rings ×4 | PETG | 15 | 1 | any | now |
| 3-slot vertical laptop dock | PETG | 165 | 10 | 220 one-piece | now |
| Cable label clips ×20 (Cat6 + USB-C) | PETG | 26 | 2.5 | any | now |
| Studio shelf brush-lip strip | PETG | 18 | 1.5 | 220 (turn 45°) | now |
| Under-desk cable clips ×12 | PETG | 40 | 2.5 | any | now |
| NAS SSD cage + board tray, 2U | PETG | 150 | 9 | 256 | later |

## Labels

Every cable gets a write-on tab at both ends: the node name at the device end, the jack number at the rack end. Colours follow the port map: green Studio, yellow NAS, orange Jetson, red uplink, purple laptops, blue spare. Velcro only.

## Assembly order

1. Paper-fit test: print the 1U blank at 10% infill first and check it against the T2 rails before printing the rest.
2. Build the frame on the floor. Fit the 0.5U shelf at U2.5 and check that it is level before the Studio goes on.
3. Mount bottom to top: pass-through, NAS slot blank, Studio shelf, bridge shelf, spare blank, switch, patch panel, window, nameplate.
4. Set up the Opal in repeater mode on the house Wi-Fi (from the MacBook, before it goes into the rack). Plug its LAN port into switch P4.
5. At the back, plug each device into its patch jack (Studio 1, NAS 2, Jetson 3, bridge 4) and strap the runs to the left rear post. Power cords go down the right rear post.
6. At the front, link jack n to switch port Pn with the 0.15 m patch of that colour.
7. Set the rack on the L-desk right end, 40 mm off the wall, directly above the UPS on the CPU shelf; drop the cords behind the desk edge.
8. Run three flat cables from patch jacks 5–7 along the under-desk clips to the laptop dock in the window corner. Label both ends of every cable.
9. Move the Studio from Wi-Fi to Ethernet: update the DHCP reservation to the en0 MAC, then reboot once and check it comes back unattended (FileVault is off, auto-login on).
