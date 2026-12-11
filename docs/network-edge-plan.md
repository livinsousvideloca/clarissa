# Lab firewall node plan: M920Q with Proxmox, OPNsense and Pi-hole

**Status:** planned 2026-12-11, uplink revised the same day (Wi-Fi bridge until the house cable lands). Switch (Omada ES206X-M2) arrives 12-11, M920Q arrives Tue 12-15.

**Summary:** the M920Q runs Proxmox with an OPNsense VM and a Pi-hole container, and sits between the house network and the rack switch as a **lab firewall**. The ISP modem/router stays exactly where it is, in its own room, as the house edge. Nothing about the house network changes, so the ISP router is the fallback at every step. Until a house cable reaches the rack, a **GL.iNet Opal travel router in repeater mode** joins the house Wi-Fi and hands the rack a wired uplink. The one onboard NIC is handled as **router-on-a-stick**: one cable to the Omada carries the uplink side (VLAN 10) and the lab side (VLAN 20) as 802.1Q tags. No NIC parts to buy, and it is the VLAN lab your networking classes describe.

## Assumptions

- ISP modem/router: in another room, stays the house edge and DHCP/DNS server for the house. Its LAN subnet is called `<HOUSE_SUBNET>` here.
- Lab subnet: a private /24 that does not overlap the house subnet or Tailscale's `100.64.0.0/10`, called `<LAB_SUBNET>` (for example `10.20.20.0/24`). Firewall LAN = `.1`, Pi-hole = `.53`.
- M920Q: i5-8500T, 16 GB, 256 GB NVMe, one onboard Intel 1 GbE port. Windows 11 is wiped (nothing on it to keep).
- Switch: 5 × 2.5G RJ45 + 1 × SFP+, easy-managed, 802.1Q tag VLANs (32 groups), web UI in standalone mode (no Omada controller).
- Proxmox VE and OPNsense: current stable ISOs on the day.
- Uplink: no cable from the ISP router to the rack yet. The Opal (GL-SFT1200) joins the house Wi-Fi in repeater mode and serves its own subnet, called `<UPLINK_SUBNET>` (GL.iNet's default is `192.168.8.0/24`). When the house run reaches patch jack 4, it replaces the Opal on P3 and nothing else changes.

## Uplink options (no cable yet)

| Option | Cost | Good | Bad | Verdict |
|---|---|---|---|---|
| **Wi-Fi bridge: GL.iNet Opal in repeater mode, Ethernet into Omada P3** | about $31–40 | Proxmox and OPNsense see a normal wired WAN; Wi-Fi config lives in a box with a web UI; swap for the house cable later with no other change | One more NAT layer (ISP → Opal → OPNsense); Wi-Fi 5, roughly 200–400 Mbps real-world, fine for a lab | **Recommended** |
| Faster bridge: GL.iNet Beryl AX (GL-MT3000) in repeater mode | about $80–90 | Wi-Fi 6 and a 2.5G port, about twice the Opal's throughput | Twice the price for a stopgap | Only if the lab needs the speed |
| M920Q built-in Wi-Fi | $0 (if the renewed unit even has the M.2 card) | No extra box | A Wi-Fi client can't join a Linux bridge, so Proxmox would have to route and NAT it by hand (`wpa_supplicant`, no GUI), and OPNsense could not own the WAN. Passing the card through to OPNsense instead runs into FreeBSD's weak Intel Wi-Fi drivers. Fragile on reboot, hard to debug remotely | Skip |

The 2026-12-08 decision dropped the Opal because it would have slowed the Studio. That doesn't apply here: the Studio keeps its own Wi-Fi 7 link, and the Opal only feeds the lab.

## NIC options

| Option | Cost | Good | Bad | Verdict |
|---|---|---|---|---|
| **Router-on-a-stick** (VLANs on the Omada) | $0 | Works Tuesday; teaches 802.1Q trunks; one cable | WAN and LAN share one 1G port (full duplex, so downloads still reach about 940 Mbps); a switch mistake can bridge uplink and lab | **Recommended now** |
| PCIe riser (Lenovo 01AJ940) + low-profile dual-port NIC | $50–90 | Separate physical WAN/LAN; cleanest firewall | Riser, card and rear bracket to source; i226 cards have had driver quirks (Intel i350-T2 is the safe 1G pick) | Upgrade if this ever becomes the whole-house edge |
| USB 2.5G adapter (RTL8156) | $20–30 | Cheap, fast | USB NICs drop and rename under load; poor fit for a firewall WAN | Skip |

## Topology

```
ISP modem/router (other room, untouched, house DHCP/DNS)
   │  house LAN = <HOUSE_SUBNET>
   ┆  Wi-Fi
GL.iNet Opal, repeater mode (at the rack; NAT + DHCP for <UPLINK_SUBNET>)
   │  Opal LAN port (later: the house cable on jack 4 replaces the Opal here)
   ▼
Omada P3  (access, untagged VLAN 10 "uplink")
Omada P2  (trunk to M920Q: untagged VLAN 10 + tagged VLAN 20)
   │
   M920Q, Proxmox host on vmbr0 (VLAN-aware)
     ├─ Proxmox admin IP: VLAN 10 untagged, Opal DHCP reservation, + Tailscale
     ├─ OPNsense VM: WAN = vmbr0 untagged (uplink), LAN = vmbr0 tag 20 → <LAB_SUBNET>.1
     └─ Pi-hole LXC: vmbr0 tag 20 → <LAB_SUBNET>.53
   │
Omada P1  (access, untagged VLAN 20) Mac Studio en0, moved last
Omada P4  (access, untagged VLAN 20) lab clients: Dell, Intel MBP
Omada P5  (default VLAN 1, switch management, rescue port)
SFP+      unused
```

The Proxmox admin address sits on the uplink side on purpose: if the OPNsense VM is down or misconfigured, Proxmox still has internet and stays reachable over Tailscale. The Opal's NAT hides it from the house LAN, so Tailscale (or a monitor and keyboard) is the way in.

**Rack:** the M920Q (183 × 179 × 35 mm) fits a 1U Tiny mount in the free T1 Plus U7 slot, on a UPS battery outlet next to the switch. The Opal is pocket-sized: velcro it to the top of the rack (Wi-Fi reception) and power it from a UPS USB port or brick.

**Port count:** five ports are full with the plan above. The NAS and Jetson (spring) will need a second small switch on P4, or a bigger switch. The 8-port map in [hardware-plan.md](hardware-plan.md) is superseded by the table above until then.

## Parts list

| Part | Need | Cost |
|---|---|---|
| [GL.iNet Opal GL-SFT1200](https://www.gl-inet.com/products/gl-sft1200/) travel router | Required until the house cable lands | $31–40 |
| 2 × short Cat6 patches (M920Q → P2, Opal → P3) | Required (rainbow patches already planned) | have |
| 1U Tiny mount for U7 (print, PETG) | Nice | print |
| USB stick, 8 GB+ (Proxmox ISO) | Required | have |
| Riser 01AJ940 + low-profile dual NIC + bracket | Only for the upgrade path | $50–90 |

## Tuesday install order

Each step names the networking concept it exercises and a check to run. ⚠ marks a step to flag before doing.

0. **Opal (when it arrives).** Admin password, firmware update, then Internet → Repeater → join the house Wi-Fi (5 GHz). Leave its own Wi-Fi off; only the LAN port is used. If its subnet clashes with `<HOUSE_SUBNET>` or `<LAB_SUBNET>`, change it under Network → LAN.
   *Concept: Wi-Fi client vs access point, NAT, why a Wi-Fi client can't be bridged (one MAC per association).* *Check:* a laptop on the Opal's LAN port gets a `<UPLINK_SUBNET>` lease and reaches the internet.
1. **Switch first (any day this week; nothing depends on it yet).** Set an admin password, update firmware. Create VLAN 10 "uplink" and VLAN 20 "lab". P3 untagged 10 (PVID 10). P2 untagged 10 + tagged 20 (PVID 10). P1 and P4 untagged 20 (PVID 20). Leave P5 on VLAN 1 with the management IP.
   *Concept: VLANs, 802.1Q tags, PVID, access vs trunk ports.* *Check:* write the port table on paper before clicking; afterwards a laptop on P5 can still open the switch UI.
2. **⚠ M920Q BIOS, then wipe Windows.** Update BIOS, enable VT-x and VT-d, set *After power loss = Power On*. Install Proxmox VE from USB onto the NVMe (this erases Windows). Plug the onboard NIC straight into the Opal's LAN port for the install so it gets an uplink IP.
   *Concept: DHCP (DORA), hypervisor vs VM.* *Check:* note the lease the Opal hands out, then make it a reservation in the Opal (Network → LAN → Address Reservation).
3. **Proxmox network.** Mark `vmbr0` VLAN-aware (Datacenter → node → Network → vmbr0 → VLAN aware, Apply). Move the M920Q to switch P2 and the Opal to P3. Install Tailscale on the host and sign in.
   *Concept: Linux bridge as a virtual switch; tagged traffic on one wire.* *Check:* Proxmox UI still loads at `https://<PROXMOX_HOST>:8006`; `ip -d link show vmbr0` shows `vlan_filtering 1`.
4. **OPNsense VM** (2 vCPU, 4 GB, 32 GB disk, two VirtIO NICs: net0 on vmbr0 untagged = WAN, net1 on vmbr0 tag 20 = LAN). WAN: DHCP from the Opal. LAN: static `<LAB_SUBNET>.1/24`, DHCP server on for a pool such as `.100–.199`. Leave *Block private networks* off on WAN, because the WAN sits in the Opal's private subnet. Start on boot.
   *Concept: subnets, default gateway, NAT (outbound masquerade), stateful firewall (default deny in on WAN, allow out from LAN).* *Check:* laptop on P4 gets a `<LAB_SUBNET>` lease; `traceroute 1.1.1.1` shows three private hops (OPNsense, the Opal, then the ISP router): three NAT layers. When the house cable replaces the Opal it drops to two.
5. **Pi-hole LXC** (Debian template, 1 core, 512 MB, 8 GB, net0 on vmbr0 tag 20, static `<LAB_SUBNET>.53`). Install Pi-hole, upstream = OPNsense (`<LAB_SUBNET>.1`) or a public resolver. In OPNsense DHCP, hand out `<LAB_SUBNET>.53` as DNS. Start on boot.
   *Concept: DNS resolution path, DHCP options (option 6).* *Check:* `dig doubleclick.net @<LAB_SUBNET>.53` returns `0.0.0.0`; the Pi-hole query log shows the laptop.
6. **Firewall rules worth writing yourself.** Lab clients may reach the internet. Lab may not start connections into `<UPLINK_SUBNET>` or `<HOUSE_SUBNET>` (block rules above the allow, or one alias of all RFC1918 ranges minus the lab), except what you choose. Nothing is forwarded from WAN.
   *Concept: rule order, first match, stateful return traffic.* *Check:* from the lab laptop, `ping <OPAL_IP>` fails after the rule, internet still works; watch the hits in Firewall → Log Files → Live View.
7. **Back up.** OPNsense: System → Configuration → Backups → download the XML to the MacBook (contains secrets, store it with the password manager, not in this repo). Proxmox: `vzdump` both guests to local storage once, until the NAS exists.
8. **⚠ Move the Mac Studio (separate day, optional).** Today en0 is on the rack switch with a link-local address while Wi-Fi carries internet. Once P1 serves DHCP, macOS will prefer Ethernet and route through the lab firewall. Decide first, then either: keep Wi-Fi first (`networksetup -ordernetworkservices` with Wi-Fi at the top) or let Ethernet win and reboot once to prove it comes back unattended. Tailscale works through double NAT; `tailscale netcheck` shows the NAT type.
   *Concept: route metrics and interface priority, NAT traversal.* *Check:* `route -n get default` on the Studio, then `curl -fsS https://studio.<TAILNET>.ts.net:11434/api/tags` from the phone.

## Flag before doing

- Wiping Windows on the M920Q (step 2). Irreversible, nothing to keep, but say so first.
- Turning on the OPNsense LAN DHCP server (step 4): anything on VLAN 20, the Studio included, starts taking leases. Set the Studio's service order first or unplug P1 until step 8.
- Moving the Studio onto the lab LAN (step 8).
- Any change to the ISP router. The plan needs none. No port forwards or DMZ on the ISP router, the Opal or OPNsense.

## Rollback

| Step | Roll back |
|---|---|
| Any lab problem | The house network was never touched. Unplug the uplink from P3 and every house device is as it was. |
| Lab client loses internet | Put it back on Wi-Fi, or move its cable to P5. |
| Studio on lab LAN misbehaves | Put Wi-Fi back on top of the service order (or unplug P1); Tailscale reconnects in seconds. |
| OPNsense broken | Proxmox keeps internet through the Opal and stays reachable over Tailscale. Restore the VM from `vzdump`, or import the saved XML into a fresh OPNsense VM. |
| Opal drops off the Wi-Fi | Lab loses internet only; the house and the Studio are unaffected. Power-cycle the Opal, or plug a laptop into its LAN port to fix it. |
| Switch config wrong | Laptop on P5 fixes it; worst case, hold the reset button and redo step 1. |
| Abandon the plan | Remove the M920Q, set every switch port back to VLAN 1. Back to today's rack-only switch. |

## Later, not now

- **Whole-house edge** (OPNsense in front of everything, ISP gateway in bridge mode): needs the dual-NIC riser, an ISP-specific bridge procedure and a maintenance window. Most disruptive change in the lab; plan separately.
- **Pi-hole for the whole house or the tailnet:** point the ISP router's DHCP DNS, or Tailscale's DNS settings, at a Pi-hole on the house side. Separate decision.
- **Tailscale subnet router** on OPNsense or Proxmox to reach lab IPs from the phone: flag first (route change).

## Sources

- [Omada ES206X-M2 specs](https://www.omadanetworks.com/ca/business-networking/omada-switch-agile/es206x-m2/)
- [M920q PCIe riser 01AJ940 listings](https://www.ebay.com/itm/404630637366)
- [OPNsense forum: Intel i225/i226 issue tracking](https://forum.opnsense.org/index.php?topic=38055.0)
- [GL.iNet Opal GL-SFT1200](https://www.gl-inet.com/products/gl-sft1200/), about $31 on sale ([Slickdeals](https://slickdeals.net/f/18278410-gl-inet-gl-sft1200-opal-secure-travel-wifi-router-ac1200-dual-band-gigabit-ethernet-wireless-network-ipv6-usb-2-0-repeater-bridge-access-point-mode-router-for-publi-30-88))
