# Mudtopia · The four frontier houses

## Gameplay

Captured from the local game at 1280 × 800 with the HUD hidden. Each village's emblem also appears at the entrance to its boss arena.

| Cinderbridge | Snowbell |
|---|---|
| ![Brass crucibles](ash.jpg) | ![Rime stars](ice.jpg) |
| **Glowcap Hollow** | **Vesper Watch** |
| ![Bell orchids](wild.jpg) | ![Split suns](night.jpg) |

| Vulkran | Veyra | Orrus |
|---|---|---|
| ![Caldera](kiln.jpg) | ![Glacier](glacier.jpg) | ![Bloom](spore.jpg) |

| Dragon and companion | Cinder Knight | Winter equipment |
|---|---|---|
| ![Fire dragon](drake.jpg) | ![Breastplate](ashknight.jpg) | ![Rimewake and Polar Vespers](gear.jpg) |

[Mounted flight](flight.jpg) · [Lantern Mire on low settings](mire-low.jpg)

## Blender

[Cycles kit proof](../regalia-blender.png) · [Rebuild and test instructions](../../blender/regalia/README.md)

The head fittings follow the skull joint. The bank renders use sampled game motion and simplified studio materials.

| Fire | Ice | Dark |
|---|---|---|
| ![Flame diadem](fire-bank.png) | ![Icicle crown](ice-bank.png) | ![Thorn crown](dark-bank.png) |

## Performance notes

Local headless Chrome, cold browser contexts, same fire companion save. Times include the title transition. Other work continued on this shared build during the checks. These individual runs are useful for sizing the load, and wall-clock measurements varied with concurrent work.

| Metric | Normal before | Normal after | Low before | Low after |
|---|---:|---:|---:|---:|
| Encoded local resources, KiB | 74,198 | 62,976 | 73,280 | 62,059 |
| Click to title dismissal, seconds | 4.089 | 3.871 | 3.756 | 3.157 |
| Opening view, draw calls | 633 | 479 | 410 | 415 |
| Opening view, triangles | 3,354,713 | 1,975,122 | 1,873,540 | 1,436,894 |
| Median CPU render submission, ms | 2.3 | 2.4 | 2.0 | 1.7 |

The opening view compares the last sampled baseline frame with the highest count in the new 13-frame window. The new schedule spreads reflection and shadow work over separate frames during steady gameplay. The revised opening averages 392 calls and 1.66 million triangles in normal mode, 296 calls and 971 thousand triangles on low. Splitting distant batches can add calls while reducing triangles. CPU submission medians use nine matching camera locations. They exclude GPU completion. No sustained FPS target was verified.
