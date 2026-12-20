# Copperbluff Main Street Kit

Build a frontier town with false-front shops, covered boardwalks and a sand street.

Copperbluff Frontier · Version 1.0.2 · CC0

| Family | Models |
| --- | ---: |
| Building modules | 17 |
| Assembled buildings | 7 |
| Street and interior props | 22 |

The 46 models use 21,732 triangles in total. The asset manifest lists
triangle counts, local bounds and interchange filenames. The 5 Blender
showcase scenes provide editable camera, lighting and cutaway setups.

## Use the assets

Import individual models from `GLB` or `FBX`, or open `Source/Copperbluff Main Street.blend`.
The source opens on the diorama. Switch to **02 - Kit Library** for the marked
assets. Models use metres, a 4 m structural grid, base-centred pivots, and metric
UVs with a 2 m repeat for tiling surfaces. Blender uses +Z up and −Y front.
Godot imports them as +Y up and +Z front.

The boardwalk and building floors sit 0.4 m above ground. Snap walls at floor
height and add 3.2 m per storey. Place the two-rise steps with their high edge
against the boardwalk. The static building exports include their furnishings.
Use the movable Godot scenes with the corresponding demo building shells for
interactive doors and use the kit exports for static placement.

## Godot 4

Import `Godot/project.godot`. Drag to orbit and scroll to zoom. Keys 1–4 select
Street, Saloon, Law and Sunset. G toggles the bat-wings, R opens them the other
way, J toggles the jail gate, B toggles the safe, and W starts or stops the
windmill. The four reusable scenes are under `Godot/scenes`.

- `town_batwing_doors.tscn` — `open()`, `close()`, `toggle()` and the `opened` / `closed` signals. Use `open_reverse()` for the opposite swing.
- `town_jail_bars.tscn` — `open()`, `close()`, `toggle()` and the `opened` / `closed` signals.
- `town_safe.tscn` — `open()`, `close()`, `toggle()` and the `opened` / `closed` signals.
- `town_windmill.tscn` — `start()`, `stop()`, `toggle()` and the `started` / `stopped` signals.

## Rebuild and verify

Run the commands from the release folder:

```sh
blender -b --factory-startup --python-exit-code 1 -P Source/build_kit.py -- --mode all
blender -b --factory-startup --python-exit-code 1 -P Source/package_release.py
blender -b --factory-startup --python-exit-code 1 -P Source/shared/showcase_check.py -- "Source/Copperbluff Main Street.blend"
python Godot/verify_godot.py Godot --static-only
python Godot/verify_godot.py Godot --engine "/path/to/godot"
```

The source rebuild writes beneath `Source/release/copperbluff-main-street-kit/`.
The Godot verifier imports and runs a scratch copy of the demo.

Made by Benny, with AI tools. Released under CC0 1.0 Universal.
