#!/usr/bin/env python3
"""Import the CC0 Copperbluff GLB runtime assets from the original kit ZIP."""
from pathlib import Path
from zipfile import ZipFile
import json
import shutil
import sys

archive = Path(sys.argv[1] if len(sys.argv) > 1 else "incoming/copperbluff-main-street-kit.zip")
root = Path("public/assets/copperbluff")
prefix = "copperbluff-main-street-kit/"
if not archive.is_file():
    raise SystemExit(f"Archive not found: {archive}")

with ZipFile(archive) as zf:
    names = set(zf.namelist())
    manifest_path = prefix + "asset-manifest.json"
    license_path = prefix + "LICENSE.txt"
    if manifest_path not in names or license_path not in names:
        raise SystemExit("This does not look like the Copperbluff Main Street Kit archive.")
    manifest = json.loads(zf.read(manifest_path))
    model_paths = sorted(n for n in names if n.startswith(prefix + "GLB/") and n.lower().endswith(".glb"))
    demo_paths = sorted(n for n in names if n.startswith(prefix + "Godot/assets/") and n.lower().endswith(".glb"))
    if len(model_paths) < 40:
        raise SystemExit(f"Expected the kit's GLB library; found only {len(model_paths)} models.")

    models_dir = root / "models"
    demo_dir = root / "demo-reference"
    models_dir.mkdir(parents=True, exist_ok=True)
    demo_dir.mkdir(parents=True, exist_ok=True)
    for name in model_paths:
        target = models_dir / Path(name).name
        target.write_bytes(zf.read(name))
    for name in demo_paths:
        target = demo_dir / Path(name).name
        target.write_bytes(zf.read(name))
    (root / "asset-manifest.json").write_bytes(zf.read(manifest_path))
    (root / "LICENSE.txt").write_bytes(zf.read(license_path))
    readme = prefix + "README.md"
    if readme in names:
        (root / "SOURCE-README.md").write_bytes(zf.read(readme))

    summary = {
        "source": "Copperbluff Main Street Kit",
        "creator": "BennyTheHeal",
        "license": "CC0 1.0",
        "runtimeModelCount": len(model_paths),
        "demoReferenceModelCount": len(demo_paths),
        "runtimeDirectory": "public/assets/copperbluff/models/",
        "demoReferenceDirectory": "public/assets/copperbluff/demo-reference/",
        "manifest": "public/assets/copperbluff/asset-manifest.json",
        "note": "GLB files are the runtime source of truth. FBX and Blender/Godot project files are intentionally not duplicated into the browser build."
    }
    (root / "IMPORT-INFO.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps(summary, indent=2))
