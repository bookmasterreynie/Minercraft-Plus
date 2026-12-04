# Minercraft v33 — Realm, HUD, Portal and Terrain Reliability

## Fixed
- Restores/rebuilds the nine-slot HUD hotbar and its selector, slot nodes and stat rows when UI initialization or a state transition leaves them incomplete. HUD visibility is synchronized with the actual gameplay state; F1 hide-HUD remains respected.
- Mounts the Fourfold Realm statue models and portal ornament group from the render loop as well as the entity update path. Includes a four-statue fallback layout for stale/unavailable page-side generator metadata.
- The Fourfold Realm terrain worker is limited to one worker to reduce duplicated realm structure caches and peak memory pressure. Other dimensions use at most two workers. Worker startup now has a ready-handshake timeout and detailed dimension/version/chunk/stack diagnostics before falling back.
- Preserves a valid realm generator version in migrated save metadata instead of unconditionally downgrading it to version 1.
- The Last Horizon is gated on the real End-exit dimension transition. When the defeated Starwing exit portal switches the player from End to Overworld, it persists the trigger before travel and re-arms legacy v31 saves whose poem had previously been marked shown at boss defeat. Death respawn or unrelated dimension travel does not trigger the poem.
- Bumped the service-worker cache to v33.

## Compatibility
- Existing player-edited blocks and saved world metadata are retained. New realm version 2 sky-island terrain remains deterministic.
- The realm scenery models are visual scene objects; they do not modify the block registry or saved block IDs.


## Realm arrival correction

The End-to-Outer-Realm transition now places the player on the v2 landing terrace at (0.5, 62, 57.5). Dimension switches pass a saved position and therefore bypass the ordinary `settleRealmSpawn()` routine; the former z=34.5 spawn was left below the elevated bridge. Returning from the Outer Realm through its gateway now places the player beside the stored End-side gateway instead of the old central End spawn.
