# Clarissa hardware plan

Generated from `hardware/data.js` by `node hardware/build.js`; edit the data, not this file. Prices checked 2026-12-03.

**Summary:** an 8U DeskPi RackMate T1 Plus on the right end of the L-desk, directly above the CP1350PFCLCD UPS on the CPU shelf, holds every always-on node; a 4U T0 Plus stacks on top when the NAS arrives (about 725 mm overall, T0 Plus height estimated). A 9U rack was ruled out: desktop 9U racks are about 200 mm deep, too shallow for the 197 mm Studio plus its rear cables. The laptops (Intel MBP headless, Dell, Air later) stand in a printed 3-slot dock in the window corner. Buy now about $500–577; print about 609 g (40 h) at the library; later about $1278–1690 (NAS + Jetson).

## Rack units (top down)

| Rack · U | Unit | Source | Note |
| --- | --- | --- | --- |
| T0 Plus U3–4 | AI HOMELAB window panel | later | Printed now if you like; it needs the top rack to hang in |
| T0 Plus U1–2 | 2U mini NAS | later | N100-class board + 4 × 2.5" SSD in a printed cage |
| T1 Plus U8 | CLARISSA nameplate | print | Two-colour print, or plain print + kit vinyl |
| T1 Plus U7 | Spare 1U, doodle blank | print | The one free slot until the top rack arrives |
| T1 Plus U6 | Keystone patch panel | print | Device runs land at the back; 0.15 m rainbow patches to the switch at the front |
| T1 Plus U5 | 2.5G switch on a printed mount | buy | 8 × 2.5G + 1 × 10G SFP+ |
| T1 Plus U4 | Wi-Fi bridge + DAC shelf | print | Topping DX1 II + Opal now. When Ethernet reaches the desk the Opal leaves, the DX1 slides right and the Jetson takes the left half |
| T1 Plus U1–3 | Mac Studio on 0.5U heavy-duty shelf | buy | Bought shelf: 25 kg rating; intake underneath, exhaust out the back |
| T1 Plus U1 | Pass-through panel | print | Power cords from the UPS enter here |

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
| Topping DX1 II | Studio USB | 3 | Bus-powered from the Studio, so it rides the UPS with it |
| Fast-tier NVMe (later) | Studio USB | 7 | Bus-powered from the Studio |
| NAS (later) | Battery | 30 | picoPSU brick |
| Jetson (later) | Battery | 25 | 19 V brick, Super mode |
| Spare | Battery |  | keep one free |
| Monitor PA278QV | Surge | 30 |  |
| Laptop chargers ×3 | Surge |  | not counted: they run on battery |

Worst case on battery: 273 W of 880 W. No power strip goes into the UPS.

## Buy now ($500–577)

| Item | Qty | Price | Status | Note |
| --- | ---: | ---: | --- | --- |
| [DeskPi RackMate T1 Plus, 8U 10" frame, 260 mm deep](https://www.newegg.com/52pi-t1-plus-silver-rack-cabinet/p/2BA-01UE-00040) | 1 | $118–129 | Listed | About $118 on Amazon late Nov; $109–129 price history |
| [52Pi 0.5U heavy-duty rack shelf (Studio)](https://www.newegg.com/52pi-0-5u-high-duty-rack-shelf/p/2BA-01UE-00022) | 1 | $28 | Listed | Rated 25 kg; listed for RackMate T0/T1, confirm it fits the Plus |
| [Unmanaged switch, 8 × 2.5G + 1 × 10G SFP+](https://www.newegg.com/yulinca-8x2-5g-1x10g-sfp-unmanaged/p/0XP-06PV-001X4) | 1 | $83–91 | Listed | YuLinca / Binardat class; body must be ≤ 210 mm wide |
| [GL.iNet Opal (GL-SFT1200) as Wi-Fi bridge](https://store-us.gl-inet.com/collections/us-local-free-shipping/products/united-states-opal-gl-sft1200-gigabit-wireless-router-dual-band-openwrt-ipv6-tor) | 1 | $40 | Listed | Repeater mode; LAN port feeds the switch |
| [Topping DX1 II DAC / headphone amp](https://linsoul.com/products/topping-dx1-ii) | 1 | $119 | Listed | 100 × 100 × 32 mm, USB-C powered; skip if you already have one |
| USB-C to USB-C data cable, 0.5 m | 1 | $8–10 | Estimate | DX1 rear to a Studio rear port, straight down |
| Slim Cat6 patch cables, 0.15 m, rainbow colours | 8 | $14–20 | Estimate | Front patches: green, yellow, orange, red, 3 purple, blue |
| Slim Cat6, 0.5 m (rear device runs) | 4 | $8–12 | Estimate | Studio, NAS, Jetson, bridge |
| Flat Cat6, 2 m (patch panel → laptop dock) | 3 | $12–18 | Estimate | Purple if available |
| Cat6 keystone couplers, 10-pack | 1 | $8–12 | Estimate | Pass-through, no punch-down tool needed |
| USB-C to Gigabit Ethernet adapter | 2 | $20–28 | Estimate | Intel MBP and Dell have no RJ45 |
| M6 cage nuts + screws, 20-pack | 1 | $6–10 | Estimate | For the printed panels |
| Hook-and-loop cable ties, roll | 1 | $6–10 | Estimate | No zip ties |
| Filament or library print fees (~700 g) | 1 | $30–50 | Estimate | Platinum-grey PLA + PETG; libraries charge per gram |

## Later ($1278–1690)

| Item | Qty | Price | Status | Note |
| --- | ---: | ---: | --- | --- |
| [DeskPi RackMate T0 Plus, 4U, stacked on top](https://deskpi.com/products/deskpi-rackmate-t0-plus-rackmount-10-inch-4u-server-cabinet-for-network-servers-audio-and-video-equipment) | 1 | $72–90 | Listed | $89.99 at DeskPi (sold out 2026-12-03); $72–84 on Amazon |
| 2 TB NVMe SSD (fast tier: model library, datasets) | 1 | $120–305 | Estimate | Prices swung widely in Nov 2026; buy on sale, or when the Studio drops under 100 GB free |
| USB4 40 Gbps NVMe enclosure (ASM2464PD class) + short cable | 1 | $87–146 | Estimate | Not plain USB: about 3× faster, and TRIM works. Bus-powered from the Studio |
| NAS board, N100/N150 mini-ITX, 6 × SATA | 1 | $130–180 | Estimate | Spring, with the NAS phase |
| 2 TB SATA SSD | 4 | $400–480 | Estimate | 4 × 1 TB halves this |
| 16 GB SO-DIMM + picoPSU kit | 1 | $70–90 | Estimate |  |
| Jetson Orin Nano Super Developer Kit | 1 | $399 | Listed | List price since July 2026; May in the plan |

## Prints

See [hardware/prints/README.md](../hardware/prints/README.md) for sources and bed notes.

| Part | Material | g | h | Bed | Phase |
| --- | --- | ---: | ---: | --- | --- |
| [CLARISSA nameplate, 1U solid blank](https://makerworld.com/en/models/1071483-server-network-rack-10-inch) | PLA platinum + black | 45 | 3 | 256 one-piece / split | now |
| [AI HOMELAB window, 2U solid blank](https://makerworld.com/en/models/1071483-server-network-rack-10-inch) | PLA platinum | 90 | 5 | 256 one-piece / split | later |
| [Doodle blank, 1U](https://makerworld.com/en/models/1071483-server-network-rack-10-inch) | PLA black | 45 | 3 | 256 one-piece / split | now |
| [Keystone patch panel, 1U, 10 ports](https://www.printables.com/model/1088263-10-inch-keystone-patchpanel-x10-ports) | PETG | 60 | 4 | 256 | now |
| [Switch mount, 1U](https://makerworld.com/en/models/1488064-fully-parametric-server-network-device-rack-mount) | PETG | 70 | 4 | 256 | now |
| [Bridge + DAC shelf, 1U](https://makerworld.com/en/models/1488064-fully-parametric-server-network-device-rack-mount) | PETG | 80 | 5 | 256 | now |
| Pass-through panel, 0.5U | PETG | 25 | 1.5 | 256 / split | now |
| Clip-on D-rings ×4 | PETG | 15 | 1 | any | now |
| 3-slot vertical laptop dock | PETG | 165 | 10 | 220 one-piece | now |
| Cable label clips ×20 (Cat6 + USB-C) | PETG | 26 | 2.5 | any | now |
| Studio shelf brush-lip strip | PETG | 18 | 1.5 | 220 (turn 45°) | now |
| Headphone hook, clips to the right front post | PETG | 20 | 1.5 | any | now |
| Under-desk cable clips ×12 | PETG | 40 | 2.5 | any | now |
| NAS SSD cage + board tray, 2U | PETG | 150 | 9 | 256 | later |

## Labels

Every cable gets a write-on tab at both ends: the node name at the device end, the jack number at the rack end. Colours follow the port map: green Studio, yellow NAS, orange Jetson, red uplink, purple laptops, blue spare. Velcro only.

## Assembly order

1. Paper-fit test: print the 1U blank at 10% infill first and check it against the T1 Plus rails before printing the rest.
2. Build the T1 Plus on the floor. Fit the 0.5U shelf at U1.5 and check that it is level before the Studio goes on.
3. Mount bottom to top: pass-through, Studio shelf, bridge shelf, switch, patch panel, spare blank, nameplate.
4. Set up the Opal in repeater mode on the house Wi-Fi (from the MacBook, before it goes into the rack). Plug its LAN port into switch P4.
5. Seat the DX1 II in the left half of the bridge shelf, knob forward. Run the 0.5 m USB-C from its rear to a Studio rear port, then pick it in System Settings › Sound (Audio MIDI Setup: 48 kHz, or match the source).
6. At the back, plug each device into its patch jack (Studio 1, Jetson 3, bridge 4) and strap the runs to the left rear post. Power cords go down the right rear post.
7. At the front, link jack n to switch port Pn with the 0.15 m patch of that colour.
8. Set the rack on the L-desk right end, 40 mm off the wall, directly above the UPS on the CPU shelf; drop the cords behind the desk edge.
9. Run three flat cables from patch jacks 5–7 along the under-desk clips to the laptop dock in the window corner. Label both ends of every cable.
10. Move the Studio from Wi-Fi to Ethernet: update the DHCP reservation to the en0 MAC, then reboot once and check it comes back unattended (FileVault is off, auto-login on).
11. When Ethernet reaches the desk: retire the Opal, run the new cable to patch jack 4, slide the DX1 into the right half and leave the left half for the Jetson. If the Jetson arrives first, park the Opal on the spare 1U until then.
12. Fast tier, when the Studio drops under 100 GB free (180 GB free on 2026-12-07): fit the NVMe in the USB4 enclosure, strap it to the left rear post beside the Studio and clear of its exhaust, and plug it into a Studio Thunderbolt port. Format it APFS, point OLLAMA_MODELS at it, and make Ollama wait for the volume at boot. Keep only re-downloadable data there until the NAS backs it up.
13. Spring: take the handle off the T1 Plus, seat the T0 Plus on top as DeskPi shows, and refit the handle to the T0 Plus. Mount the NAS and the window panel, then drop the NAS run down the left rear post to patch jack 2.
