# Minercraft v32 — Elder Dragon & Fourfold Realm Overhaul

Built on v31. This update preserves the existing Starwing / The Last Horizon ending and the bundled full texture export.

## Realm generation and layout
- New Outer Realm generation version 2; legacy generator version 1 remains available for old worlds and deterministic compatibility.
- Raised central arena to a floating, faceted sky island with a tapered crystal underside, stepped perimeter, four ascending bridges, orbiting islets, and a connected lower arrival/return terrace.
- Moved the interactive heart pedestals onto the elevated arena and removed the old block-built statue silhouettes.
- Added four deterministic realm landmarks: Prism Observatory, Glowcap Cathedral, Ashen Bastion, and Rimeglass Archive.
- Added realm biome palette, sky, surface, and structure refinements.

## Models, creatures, and visuals
- Added sculpted 3D guardian statue models with biome-specific materials, runes, gems, and subtle orbit animation.
- Revised ordinary Enderman skin and four realm stalker silhouettes/skins.
- Enhanced realm fauna models with biome-specific appendages and materials.
- Reworked the Elder Dragon skin with scale markings, luminous wing membranes, crests, armor details, talons, and richer animation of wings, neck, jaw, tail, and body.
- Added dimensional crystal rings, floating runes, and a crystal crown around the realm portal frame.
- Ensured the v31 full-export PNGs do not overwrite the new realm atlas painters and revised entity skins during startup; unrelated exported textures continue to load normally.

## The Last Horizon
- Keeps the poem tied to leaving the End through its exit portal after the Starwing is defeated, rather than starting at the boss-death event.
- Saves the pending/exit trigger so the flow can survive a reload.

## Compatibility and verification
- Existing block IDs and Outer Realm generator v1 remain unchanged.
- New worlds use Outer Realm generator v2; old worlds retain their saved generator version.
- Regression suites cover generation determinism, sky-island arrival/portal access, realm model registration, legacy-export texture ordering, revised Enderman/Dragon skins, and portal-gated poem flow.
