# Pixel Art Direction

## Rendering

- Base tile: 16x16 px, matching the existing world grid.
- Character frame: 16x24 px, drawn with 2-3 tone shading and selective ink outlines.
- Character sheet layout: 6 columns x 3 rows, 18 frames per sheet.
- Renderer: Phaser 4 `pixelArt: true`, `antialias: false`, `roundPixels: true`; no blur or fractional scaling.
- All textures are generated programmatically on canvas at boot. No binary sprite sheets are committed.

## Shared palette

| Token | Hex | Use |
|---|---|---|
| ink | `#2a1f14` | character and prop outline |
| shadow | `#3f2f1f` | deep shade |
| bark | `#5a4631` | dark wood and leather shadow |
| skinLight | `#d8b07a` | skin highlight |
| skin | `#b07a4a` | skin midtone |
| skinDark | `#7a4a24` | skin shade and warm wood |
| leather | `#4a2e14` | boots, belts, dark trim |
| grassLight | `#76d445` | grass highlight |
| grass | `#4ea63a` | grass midtone |
| grassDark | `#2f8a2a` | grass shade |
| grassDeep | `#1f7a2e` | canopy shadow |
| pathLight | `#f0c97a` | path highlight |
| path | `#d8a85a` | dirt midtone |
| pathDark | `#a86a3a` | dirt shade |
| waterLight | `#7be8ff` | water highlight, mage glow |
| water | `#2fa4df` | water midtone |
| waterDark | `#1f6fb8` | water shade |
| stoneLight | `#cfc6b8` | stone highlight |
| stone | `#8a8278` | stone midtone |
| stoneDark | `#5a5650` | stone shade |
| iron | `#d8a06a` | iron ore |
| steel | `#9fd3ff` | steel vein and steel accent |
| gold | `#f0c86a` | gold accent |
| goldDark | `#b8841f` | gold shade |

## Class silhouettes

| Class | Silhouette | Signature prop | Accent |
|---|---|---|---|
| warrior | broad shoulders, helm, straight posture | sword and small shield | steel `#b8c6d8`, red trim `#c4472f` |
| rogue | slim hood, light lean build | dagger | dark leather `#5a4631`, green `#4ea63a` |
| mage | robe, pointed hat | staff with cyan tip | robe `#5a4fd6`, glow `#7be8ff` |
| cleric | vestments, circlet | mace and holy emblem | cream `#f5deb0`, gold `#f0c86a` |
| ranger | light armor, cloak, quiver | bow | forest green `#2f8a2a`, brown `#7a4a24` |
| bard | jaunty cap and feather, vest | lute | plum `#8a4a7a`, warm trim `#f0c86a` |

NPCs reuse the same humanoid rig with role palettes: villager, smith, elder, guard.

## Animation budget

- Idle: 2 frames (frames 0-1), both facing down.
- Walk: 4 frames per direction, 4 directions (frames 2-17).
- Direction order: down, left, right, up.
- One shared 2-frame action pose may be reused for chop, mine and interact; no per-class action sets.

## Texture keys

- Characters: `sprite:class:<classId>`.
- NPCs: `sprite:npc:<role>`.
- Terrain and props: `tile:<legendChar>` and `tile:<variant>`.

Generators are idempotent: they check the Phaser texture cache before drawing, so repeated scene starts do not duplicate textures.
