# Copperbluff asset import

The Copperbluff Main Street Kit by BennyTheHeal is distributed under CC0 1.0.
The runtime import uses the kit's GLB exports because Babylon.js loads glTF/GLB
natively. FBX duplicates and the complete Blender/Godot projects are not shipped
in the browser asset directory.

## Import procedure

1. Upload the original archive, unchanged, to
   `incoming/copperbluff-main-street-kit.zip` on the repository's `main` branch.
2. GitHub Actions runs **Import Copperbluff asset kit**.
3. The workflow extracts the 46 runtime GLBs, the Godot demo GLB reference
   pieces, the asset manifest, and the CC0 license into
   `public/assets/copperbluff/`.
4. The workflow removes the uploaded ZIP from the repository after extraction.

Runtime models:
- `public/assets/copperbluff/models/`

Separate demo reference models (for studying hinges and moving parts):
- `public/assets/copperbluff/demo-reference/`

The original archive is not retained in Git history after the import commit;
the source ZIP should remain in the user's own files. Do not treat the imported
assets as integrated into the scene until Babylon loading, placement, and
collision behavior have been verified in-browser.
