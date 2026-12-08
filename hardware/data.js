// Single source of truth for the Clarissa physical build.
// build.js renders the page and docs/hardware-plan.md from this file.
// Prices: snapshots found 2026-12-02/03. "Listed" = seen on a retailer page; "Estimate" = typical price, not checked.

const CHECKED = '2026-12-03';

// Racks, stacked: the base T1 Plus now, the T0 Plus seated on top when the NAS arrives.
// hf = frame height without handle (mm); z0 = where the frame starts above the desk.
const RACKS = [
  { id: 'base', name: 'DeskPi RackMate T1 Plus', short: 'T1 Plus', nU: 8, hf: 418, z0: 0, phase: 'now' },
  { id: 'top', name: 'DeskPi RackMate T0 Plus', short: 'T0 Plus', nU: 4, hf: 274, z0: 418, phase: 'later', est: true },
];
const HANDLE = 33; // T1 Plus is 451 mm with its handle; the handle moves to whichever frame is on top.

// Rack units, bottom to top within each rack. u0 = start (U from the bottom of that rack), h = height in U.
// src: buy | print | later. key selects the drawing.
const UNITS = [
  { rack: 'base', key: 'pass', u0: 0, h: 0.5, name: 'Pass-through panel', src: 'print', note: 'Power cords from the UPS enter here' },
  { rack: 'base', key: 'studio', u0: 0.5, h: 2.5, name: 'Mac Studio on 0.5U heavy-duty shelf', src: 'buy', note: 'Bought shelf: 25 kg rating; intake underneath, exhaust out the back' },
  { rack: 'base', key: 'edge', u0: 3, h: 1, name: 'Wi-Fi bridge + DAC shelf', src: 'print', note: 'Topping DX1 II + Opal now. When Ethernet reaches the desk the Opal leaves, the DX1 slides right and the Jetson takes the left half' },
  { rack: 'base', key: 'switch', u0: 4, h: 1, name: '2.5G switch on a printed mount', src: 'buy', note: '8 × 2.5G + 1 × 10G SFP+' },
  { rack: 'base', key: 'patch', u0: 5, h: 1, name: 'Keystone patch panel', src: 'print', note: 'Device runs land at the back; 0.15 m rainbow patches to the switch at the front' },
  { rack: 'base', key: 'doodle', u0: 6, h: 1, name: 'Spare 1U, doodle blank', src: 'print', note: 'The one free slot until the top rack arrives' },
  { rack: 'base', key: 'name', u0: 7, h: 1, name: 'CLARISSA nameplate', src: 'print', note: 'Two-colour print, or plain print + kit vinyl' },
  { rack: 'top', key: 'nas', u0: 0, h: 2, name: '2U mini NAS', src: 'later', note: 'N100-class board + 4 × 2.5" SSD in a printed cage' },
  { rack: 'top', key: 'window', u0: 2, h: 2, name: 'AI HOMELAB window panel', src: 'later', note: 'Printed now if you like; it needs the top rack to hang in' },
];

// Switch ports. colour keys map to the rainbow.
// Jack n on the patch panel goes to switch port Pn with a 0.15 m patch in the same colour.
const PORTS = [
  { port: 'P1', to: 'Mac Studio (10GbE port, links at 2.5G)', colour: 'green', rear: '0.5 m slim, rear' },
  { port: 'P2', to: 'NAS (later)', colour: 'yellow', rear: '0.5 m slim, rear' },
  { port: 'P3', to: 'Jetson Orin Nano Super (later)', colour: 'orange', rear: '0.5 m slim, rear' },
  { port: 'P4', to: 'Opal Wi-Fi bridge, uplink to the house', colour: 'red', rear: '0.5 m slim, rear' },
  { port: 'P5', to: 'Intel MacBook Pro, headless (dock slot 1)', colour: 'purple', rear: '2 m flat + USB-C adapter' },
  { port: 'P6', to: 'Dell 16 Plus (dock slot 2)', colour: 'purple', rear: '2 m flat + USB-C adapter' },
  { port: 'P7', to: 'MacBook Air dock (from March)', colour: 'purple', rear: '2 m flat to the dock' },
  { port: 'P8', to: 'Bench jack (ArmPi, visitors)', colour: 'blue', rear: 'existing cable' },
  { port: 'SFP+', to: 'Future 10G link (Studio or NAS)', colour: 'blue', rear: 'needs a module' },
];

// UPS outlets (CP1350PFCLCD: 6 battery + 6 surge-only). w = rough peak watts.
const POWER = [
  { dev: 'Mac Studio', outlet: 'Battery', w: 200, note: '7 W idle, ~100 W running qwen3:8b' },
  { dev: 'Switch', outlet: 'Battery', w: 12, note: '12 V brick' },
  { dev: 'Opal bridge', outlet: 'Battery', w: 6, note: 'USB-C 5 V' },
  { dev: 'Topping DX1 II', outlet: 'Studio USB', w: 3, note: 'Bus-powered from the Studio, so it rides the UPS with it' },
  { dev: 'Fast-tier NVMe (later)', outlet: 'Studio USB', w: 7, note: 'Bus-powered from the Studio' },
  { dev: 'NAS (later)', outlet: 'Battery', w: 30, note: 'picoPSU brick' },
  { dev: 'Jetson (later)', outlet: 'Battery', w: 25, note: '19 V brick, Super mode' },
  { dev: 'Spare', outlet: 'Battery', w: 0, note: 'keep one free' },
  { dev: 'Monitor PA278QV', outlet: 'Surge', w: 30, note: '' },
  { dev: 'Laptop chargers ×3', outlet: 'Surge', w: 0, note: 'not counted: they run on battery' },
];

// Bill of materials. phase: now | later. src: buy | print. lo/hi in USD.
const BOM = [
  { phase: 'now', src: 'buy', item: 'DeskPi RackMate T1 Plus, 8U 10" frame, 260 mm deep', qty: 1, lo: 118, hi: 129, status: 'Listed', note: 'About $118 on Amazon late Nov; $109–129 price history', url: 'https://www.newegg.com/52pi-t1-plus-silver-rack-cabinet/p/2BA-01UE-00040' },
  { phase: 'now', src: 'buy', item: '52Pi 0.5U heavy-duty rack shelf (Studio)', qty: 1, lo: 28, hi: 28, status: 'Listed', note: 'Rated 25 kg; listed for RackMate T0/T1, confirm it fits the Plus', url: 'https://www.newegg.com/52pi-0-5u-high-duty-rack-shelf/p/2BA-01UE-00022' },
  { phase: 'now', src: 'buy', item: 'Unmanaged switch, 8 × 2.5G + 1 × 10G SFP+', qty: 1, lo: 83, hi: 91, status: 'Listed', note: 'YuLinca / Binardat class; body must be ≤ 210 mm wide', url: 'https://www.newegg.com/yulinca-8x2-5g-1x10g-sfp-unmanaged/p/0XP-06PV-001X4' },
  { phase: 'now', src: 'buy', item: 'GL.iNet Opal (GL-SFT1200) as Wi-Fi bridge', qty: 1, lo: 40, hi: 40, status: 'Listed', note: 'Repeater mode; LAN port feeds the switch', url: 'https://store-us.gl-inet.com/collections/us-local-free-shipping/products/united-states-opal-gl-sft1200-gigabit-wireless-router-dual-band-openwrt-ipv6-tor' },
  { phase: 'now', src: 'buy', item: 'Topping DX1 II DAC / headphone amp', qty: 1, lo: 119, hi: 119, status: 'Listed', note: '100 × 100 × 32 mm, USB-C powered; skip if you already have one', url: 'https://linsoul.com/products/topping-dx1-ii' },
  { phase: 'now', src: 'buy', item: 'USB-C to USB-C data cable, 0.5 m', qty: 1, lo: 8, hi: 10, status: 'Estimate', note: 'DX1 rear to a Studio rear port, straight down' },
  { phase: 'now', src: 'buy', item: 'Slim Cat6 patch cables, 0.15 m, rainbow colours', qty: 8, lo: 14, hi: 20, status: 'Estimate', note: 'Front patches: green, yellow, orange, red, 3 purple, blue' },
  { phase: 'now', src: 'buy', item: 'Slim Cat6, 0.5 m (rear device runs)', qty: 4, lo: 8, hi: 12, status: 'Estimate', note: 'Studio, NAS, Jetson, bridge' },
  { phase: 'now', src: 'buy', item: 'Flat Cat6, 2 m (patch panel → laptop dock)', qty: 3, lo: 12, hi: 18, status: 'Estimate', note: 'Purple if available' },
  { phase: 'now', src: 'buy', item: 'Cat6 keystone couplers, 10-pack', qty: 1, lo: 8, hi: 12, status: 'Estimate', note: 'Pass-through, no punch-down tool needed' },
  { phase: 'now', src: 'buy', item: 'USB-C to Gigabit Ethernet adapter', qty: 2, lo: 20, hi: 28, status: 'Estimate', note: 'Intel MBP and Dell have no RJ45' },
  { phase: 'now', src: 'buy', item: 'M6 cage nuts + screws, 20-pack', qty: 1, lo: 6, hi: 10, status: 'Estimate', note: 'For the printed panels' },
  { phase: 'now', src: 'buy', item: 'Hook-and-loop cable ties, roll', qty: 1, lo: 6, hi: 10, status: 'Estimate', note: 'No zip ties' },
  { phase: 'now', src: 'print', item: 'Filament or library print fees (~700 g)', qty: 1, lo: 30, hi: 50, status: 'Estimate', note: 'Platinum-grey PLA + PETG; libraries charge per gram' },
  { phase: 'later', src: 'buy', item: 'DeskPi RackMate T0 Plus, 4U, stacked on top', qty: 1, lo: 72, hi: 90, status: 'Listed', note: '$89.99 at DeskPi (sold out 2026-12-03); $72–84 on Amazon', url: 'https://deskpi.com/products/deskpi-rackmate-t0-plus-rackmount-10-inch-4u-server-cabinet-for-network-servers-audio-and-video-equipment' },
  { phase: 'later', src: 'buy', item: '2 TB NVMe SSD (fast tier: model library, datasets)', qty: 1, lo: 120, hi: 305, status: 'Estimate', note: 'Prices swung widely in Nov 2026; buy on sale, or when the Studio drops under 100 GB free' },
  { phase: 'later', src: 'buy', item: 'USB4 40 Gbps NVMe enclosure (ASM2464PD class) + short cable', qty: 1, lo: 87, hi: 146, status: 'Estimate', note: 'Not plain USB: about 3× faster, and TRIM works. Bus-powered from the Studio' },
  { phase: 'later', src: 'buy', item: 'NAS board, N100/N150 mini-ITX, 6 × SATA', qty: 1, lo: 130, hi: 180, status: 'Estimate', note: 'Spring, with the NAS phase' },
  { phase: 'later', src: 'buy', item: '2 TB SATA SSD', qty: 4, lo: 400, hi: 480, status: 'Estimate', note: '4 × 1 TB halves this' },
  { phase: 'later', src: 'buy', item: '16 GB SO-DIMM + picoPSU kit', qty: 1, lo: 70, hi: 90, status: 'Estimate', note: '' },
  { phase: 'later', src: 'buy', item: 'Jetson Orin Nano Super Developer Kit', qty: 1, lo: 399, hi: 399, status: 'Listed', note: 'List price since July 2026; May in the plan' },
];

// 3D prints. g = grams, hr = hours (estimates for a 0.4 mm nozzle, 0.2 mm layers).
const PRINTS = [
  { part: 'CLARISSA nameplate, 1U solid blank', mat: 'PLA platinum + black', g: 45, hr: 3, bed: '256 one-piece / split', source: 'MakerWorld 10" rack kit blank', url: 'https://makerworld.com/en/models/1071483-server-network-rack-10-inch', phase: 'now' },
  { part: 'AI HOMELAB window, 2U solid blank', mat: 'PLA platinum', g: 90, hr: 5, bed: '256 one-piece / split', source: 'MakerWorld 10" rack kit blank; hangs in the top rack', url: 'https://makerworld.com/en/models/1071483-server-network-rack-10-inch', phase: 'later' },
  { part: 'Doodle blank, 1U', mat: 'PLA black', g: 45, hr: 3, bed: '256 one-piece / split', source: 'MakerWorld 10" rack kit blank', url: 'https://makerworld.com/en/models/1071483-server-network-rack-10-inch', phase: 'now' },
  { part: 'Keystone patch panel, 1U, 10 ports', mat: 'PETG', g: 60, hr: 4, bed: '256', source: 'Printables 10-inch keystone patch panel', url: 'https://www.printables.com/model/1088263-10-inch-keystone-patchpanel-x10-ports', phase: 'now' },
  { part: 'Switch mount, 1U', mat: 'PETG', g: 70, hr: 4, bed: '256', source: 'MakerWorld parametric device mount', url: 'https://makerworld.com/en/models/1488064-fully-parametric-server-network-device-rack-mount', phase: 'now' },
  { part: 'Bridge + DAC shelf, 1U', mat: 'PETG', g: 80, hr: 5, bed: '256', source: 'MakerWorld parametric device mount; enter the DX1 front face (100 × 32 mm) so the knob and jacks stay open', url: 'https://makerworld.com/en/models/1488064-fully-parametric-server-network-device-rack-mount', phase: 'now' },
  { part: 'Pass-through panel, 0.5U', mat: 'PETG', g: 25, hr: 1.5, bed: '256 / split', source: 'Blank with a cord slot (custom, not modelled yet)', url: '', phase: 'now' },
  { part: 'Clip-on D-rings ×4', mat: 'PETG', g: 15, hr: 1, bed: 'any', source: 'Custom, not modelled yet', url: '', phase: 'now' },
  { part: '3-slot vertical laptop dock', mat: 'PETG', g: 165, hr: 10, bed: '220 one-piece', source: 'prints/cad/laptop_dock.py', url: '', phase: 'now' },
  { part: 'Cable label clips ×20 (Cat6 + USB-C)', mat: 'PETG', g: 26, hr: 2.5, bed: 'any', source: 'prints/cad/cable_label_clip.py; holds the kit\'s 34 × 11 mm tabs', url: '', phase: 'now' },
  { part: 'Studio shelf brush-lip strip', mat: 'PETG', g: 18, hr: 1.5, bed: '220 (turn 45°)', source: 'prints/cad/shelf_lip.py', url: '', phase: 'now' },
  { part: 'Headphone hook, clips to the right front post', mat: 'PETG', g: 20, hr: 1.5, bed: 'any', source: 'Custom, not modelled yet', url: '', phase: 'now' },
  { part: 'Under-desk cable clips ×12', mat: 'PETG', g: 40, hr: 2.5, bed: 'any', source: 'Custom, not modelled yet', url: '', phase: 'now' },
  { part: 'NAS SSD cage + board tray, 2U', mat: 'PETG', g: 150, hr: 9, bed: '256', source: 'Pick when the board is chosen', url: '', phase: 'later' },
];

const STEPS = [
  'Paper-fit test: print the 1U blank at 10% infill first and check it against the T1 Plus rails before printing the rest.',
  'Build the T1 Plus on the floor. Fit the 0.5U shelf at U1.5 and check that it is level before the Studio goes on.',
  'Mount bottom to top: pass-through, Studio shelf, bridge shelf, switch, patch panel, spare blank, nameplate.',
  'Set up the Opal in repeater mode on the house Wi-Fi (from the MacBook, before it goes into the rack). Plug its LAN port into switch P4.',
  'Seat the DX1 II in the left half of the bridge shelf, knob forward. Run the 0.5 m USB-C from its rear to a Studio rear port, then pick it in System Settings › Sound (Audio MIDI Setup: 48 kHz, or match the source).',
  'At the back, plug each device into its patch jack (Studio 1, Jetson 3, bridge 4) and strap the runs to the left rear post. Power cords go down the right rear post.',
  'At the front, link jack n to switch port Pn with the 0.15 m patch of that colour.',
  'Set the rack on the L-desk right end, 40 mm off the wall, directly above the UPS on the CPU shelf; drop the cords behind the desk edge.',
  'Run three flat cables from patch jacks 5–7 along the under-desk clips to the laptop dock in the window corner. Label both ends of every cable.',
  'Move the Studio from Wi-Fi to Ethernet: update the DHCP reservation to the en0 MAC, then reboot once and check it comes back unattended (FileVault is off, auto-login on).',
  'When Ethernet reaches the desk: retire the Opal, run the new cable to patch jack 4, slide the DX1 into the right half and leave the left half for the Jetson. If the Jetson arrives first, park the Opal on the spare 1U until then.',
  'Fast tier, when the Studio drops under 100 GB free (180 GB free on 2026-12-07): fit the NVMe in the USB4 enclosure, strap it to the left rear post beside the Studio and clear of its exhaust, and plug it into a Studio Thunderbolt port. Format it APFS, point OLLAMA_MODELS at it, and make Ollama wait for the volume at boot. Keep only re-downloadable data there until the NAS backs it up.',
  'Spring: take the handle off the T1 Plus, seat the T0 Plus on top as DeskPi shows, and refit the handle to the T0 Plus. Mount the NAS and the window panel, then drop the NAS run down the left rear post to patch jack 2.',
];

module.exports = { CHECKED, RACKS, HANDLE, UNITS, PORTS, POWER, BOM, PRINTS, STEPS };
