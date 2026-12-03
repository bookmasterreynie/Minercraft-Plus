#!/usr/bin/env python3
"""Minercraft PNG texture extraction and atlas packing tool.

This tool is designed for Minercraft's current 16x16 tile / 16x64 atlas:
  - Extracts named 16x16 PNG files from an atlas exported by the running game.
  - Re-packs edited PNGs into a sparse 256x1024 atlas patch.
  - Writes a JSON manifest that the companion browser loader can apply.

Requires Pillow:
    py -m pip install pillow

Examples:
    py minercraft_texture_pipeline.py extract \
        --atlas minercraft-atlas.png \
        --slots minercraft-texture-slots.json \
        --out assets/textures

    py minercraft_texture_pipeline.py build \
        --source assets/textures \
        --out assets/generated
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
import zipfile
from pathlib import Path, PurePosixPath
from typing import Any

try:
    from PIL import Image
except ImportError:  # Friendly install message for Windows users.
    print(
        "This script needs Pillow. Install it with:\n"
        "  py -m pip install pillow",
        file=sys.stderr,
    )
    raise SystemExit(2)

DEFAULT_TILE_SIZE = 16
DEFAULT_COLUMNS = 16
DEFAULT_ROWS = 64
DEFAULT_WIDTH = DEFAULT_TILE_SIZE * DEFAULT_COLUMNS
DEFAULT_HEIGHT = DEFAULT_TILE_SIZE * DEFAULT_ROWS


def fail(message: str) -> "NoReturn":
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)


def read_json(path: Path) -> dict[str, Any]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        fail(f"File not found: {path}")
    except json.JSONDecodeError as exc:
        fail(f"Invalid JSON in {path}: {exc}")
    if not isinstance(data, dict):
        fail(f"Expected a JSON object in {path}")
    return data


def load_slot_data(path: Path) -> tuple[int, int, int, dict[str, int]]:
    """Read the export format {tileSize, columns, rows, tiles:{name:index}}.

    For convenience, a plain {name:index} object is also accepted.
    """
    raw = read_json(path)
    tile_size = int(raw.get("tileSize", DEFAULT_TILE_SIZE))
    columns = int(raw.get("columns", DEFAULT_COLUMNS))
    rows = int(raw.get("rows", DEFAULT_ROWS))
    tiles_raw = raw.get("tiles", raw)

    if tile_size != DEFAULT_TILE_SIZE:
        fail(f"This Minercraft pipeline expects {DEFAULT_TILE_SIZE}x{DEFAULT_TILE_SIZE} tiles; got {tile_size}.")
    if columns != DEFAULT_COLUMNS or rows != DEFAULT_ROWS:
        fail(
            f"This Minercraft version expects a {DEFAULT_COLUMNS}x{DEFAULT_ROWS} atlas; "
            f"got {columns}x{rows}."
        )
    if not isinstance(tiles_raw, dict):
        fail("The 'tiles' field must be an object mapping texture names to atlas indexes.")

    slots: dict[str, int] = {}
    used_indexes: dict[int, str] = {}
    capacity = columns * rows
    for name, index in tiles_raw.items():
        if not isinstance(name, str) or not name or name in {"tileSize", "columns", "rows", "width", "height"}:
            continue
        try:
            slot = int(index)
        except (TypeError, ValueError):
            fail(f"Texture slot for {name!r} is not an integer: {index!r}")
        if not 0 <= slot < capacity:
            fail(f"Texture slot for {name!r} is outside the atlas: {slot}")
        if slot in used_indexes and used_indexes[slot] != name:
            fail(f"Duplicate slot {slot}: {used_indexes[slot]!r} and {name!r}")
        slots[name] = slot
        used_indexes[slot] = name

    if not slots:
        fail(f"No texture slots were found in {path}")
    return tile_size, columns, rows, slots


def save_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def tile_folder(name: str) -> str:
    if name.startswith("item_"):
        return "items"
    return "blocks"


def command_extract(args: argparse.Namespace) -> None:
    atlas_path = Path(args.atlas)
    slots_path = Path(args.slots)
    out_dir = Path(args.out)

    tile_size, columns, rows, slots = load_slot_data(slots_path)
    try:
        atlas = Image.open(atlas_path).convert("RGBA")
    except FileNotFoundError:
        fail(f"Atlas image not found: {atlas_path}")
    except Exception as exc:
        fail(f"Could not read atlas image {atlas_path}: {exc}")

    expected_size = (columns * tile_size, rows * tile_size)
    if atlas.size != expected_size:
        fail(f"Atlas must be {expected_size[0]}x{expected_size[1]} pixels; got {atlas.width}x{atlas.height}.")

    out_dir.mkdir(parents=True, exist_ok=True)
    extracted = 0
    for name, index in sorted(slots.items(), key=lambda pair: pair[1]):
        x = (index % columns) * tile_size
        y = (index // columns) * tile_size
        tile = atlas.crop((x, y, x + tile_size, y + tile_size))
        target_dir = out_dir / tile_folder(name)
        target_dir.mkdir(parents=True, exist_ok=True)
        tile.save(target_dir / f"{name}.png", format="PNG", optimize=True)
        extracted += 1

    normalized_slots = {
        "tileSize": tile_size,
        "columns": columns,
        "rows": rows,
        "width": columns * tile_size,
        "height": rows * tile_size,
        "tiles": slots,
    }
    save_json(out_dir / "texture-slots.json", normalized_slots)
    print(f"Extracted {extracted} PNG tiles into: {out_dir.resolve()}")
    print(f"Saved slot map: {(out_dir / 'texture-slots.json').resolve()}")
    print("Keep the filenames unchanged; they are the texture names used by the game.")



def command_extract_export(args: argparse.Namespace) -> None:
    """Safely unpack the browser's full visual-asset ZIP export."""
    archive_path = Path(args.archive)
    out_dir = Path(args.out).resolve()
    if not archive_path.is_file():
        fail(f"Export ZIP not found: {archive_path}")

    allowed_roots = {"atlas-source", "standalone", "data-textures", "ui"}
    allowed_root_files = {"README.txt", "manifest.json"}
    max_entries = 12000
    max_file_size = 32 * 1024 * 1024
    max_total_size = 512 * 1024 * 1024

    try:
        with zipfile.ZipFile(archive_path, "r") as bundle:
            infos = bundle.infolist()
            if len(infos) > max_entries:
                fail(f"Export contains too many files ({len(infos)}; limit {max_entries}).")

            extracted = 0
            total_size = 0
            for info in infos:
                if info.is_dir():
                    continue
                posix_path = PurePosixPath(info.filename)
                if posix_path.is_absolute() or not posix_path.parts or any(part in {"", ".", ".."} for part in posix_path.parts):
                    fail(f"Unsafe path in export ZIP: {info.filename!r}")
                if len(posix_path.parts) == 1:
                    if posix_path.name not in allowed_root_files:
                        continue
                elif posix_path.parts[0] not in allowed_roots:
                    continue
                suffix = posix_path.suffix.lower()
                supported_suffixes = {
                    ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif", ".bmp",
                    ".json", ".txt",
                }
                if suffix not in supported_suffixes:
                    continue
                if info.file_size > max_file_size:
                    fail(f"File is too large in export ZIP: {info.filename!r}")
                total_size += info.file_size
                if total_size > max_total_size:
                    fail(f"Export exceeds the {max_total_size // (1024 * 1024)} MiB extraction limit.")

                destination = (out_dir / Path(*posix_path.parts)).resolve()
                if destination != out_dir and out_dir not in destination.parents:
                    fail(f"Unsafe destination path in export ZIP: {info.filename!r}")
                destination.parent.mkdir(parents=True, exist_ok=True)
                with bundle.open(info, "r") as source, destination.open("wb") as target:
                    remaining = info.file_size
                    while remaining:
                        chunk = source.read(min(1024 * 1024, remaining))
                        if not chunk:
                            fail(f"Unexpected end of file while extracting {info.filename!r}")
                        target.write(chunk)
                        remaining -= len(chunk)
                extracted += 1
    except zipfile.BadZipFile:
        fail(f"Not a valid ZIP archive: {archive_path}")
    except OSError as exc:
        fail(f"Could not extract {archive_path}: {exc}")

    print(f"Extracted {extracted} visual asset files into: {out_dir}")
    print(f"Atlas source folder: {out_dir / 'atlas-source'}")
    print("Standalone, data-texture, UI, and documentation files are preserved in their own folders.")
    print("Only atlas-source/ is currently consumed by the game's PNG atlas override loader.")

def find_source_pngs(source_dir: Path) -> dict[str, Path]:
    if not source_dir.is_dir():
        fail(f"Source directory does not exist: {source_dir}")
    found: dict[str, Path] = {}
    for path in sorted(source_dir.rglob("*.png")):
        if path.name.lower() == "texture-atlas.png":
            continue
        name = path.stem
        if name in found:
            fail(f"Duplicate texture filename {name!r}: {found[name]} and {path}")
        found[name] = path
    return found


def command_build(args: argparse.Namespace) -> None:
    source_dir = Path(args.source)
    slots_path = Path(args.slots) if args.slots else source_dir / "texture-slots.json"
    out_dir = Path(args.out)

    tile_size, columns, rows, slots = load_slot_data(slots_path)
    pngs = find_source_pngs(source_dir)
    if not pngs:
        fail(f"No PNG files found under {source_dir}")

    unknown = sorted(set(pngs) - set(slots))
    if unknown:
        preview = ", ".join(unknown[:12])
        extra = f" (and {len(unknown) - 12} more)" if len(unknown) > 12 else ""
        fail(f"These PNG names are not in texture-slots.json: {preview}{extra}. Only replace existing game texture names.")

    atlas = Image.new("RGBA", (columns * tile_size, rows * tile_size), (0, 0, 0, 0))
    entries: list[dict[str, Any]] = []
    digest = hashlib.sha256()

    for name, path in sorted(pngs.items(), key=lambda pair: slots[pair[0]]):
        try:
            tile = Image.open(path).convert("RGBA")
        except Exception as exc:
            fail(f"Could not read {path}: {exc}")

        if tile.size != (tile_size, tile_size):
            if args.resize_nearest:
                tile = tile.resize((tile_size, tile_size), Image.Resampling.NEAREST)
                print(f"Resized {path} to {tile_size}x{tile_size} with nearest-neighbour scaling")
            else:
                fail(
                    f"{path} is {tile.width}x{tile.height}; expected {tile_size}x{tile_size}. "
                    "Use --resize-nearest to resize it, or fix the image in your editor."
                )

        index = slots[name]
        x = (index % columns) * tile_size
        y = (index // columns) * tile_size
        atlas.paste(tile, (x, y))
        raw_pixels = tile.tobytes()
        digest.update(name.encode("utf-8"))
        digest.update(b"\0")
        digest.update(str(index).encode("ascii"))
        digest.update(b"\0")
        digest.update(raw_pixels)
        entries.append({
            "name": name,
            "index": index,
            "x": x,
            "y": y,
            "file": path.relative_to(source_dir).as_posix(),
        })

    out_dir.mkdir(parents=True, exist_ok=True)
    atlas_path = out_dir / "texture-atlas.png"
    manifest_path = out_dir / "texture-manifest.json"
    atlas.save(atlas_path, format="PNG", optimize=True)

    manifest = {
        "format": "minercraft-texture-pack",
        "version": 1,
        "buildId": digest.hexdigest()[:16],
        "tileSize": tile_size,
        "columns": columns,
        "rows": rows,
        "width": columns * tile_size,
        "height": rows * tile_size,
        "atlas": "texture-atlas.png",
        "tiles": entries,
    }
    save_json(manifest_path, manifest)

    print(f"Packed {len(entries)} texture PNGs into: {atlas_path.resolve()}")
    print(f"Wrote runtime manifest: {manifest_path.resolve()}")
    print(f"Atlas dimensions: {atlas.width}x{atlas.height} ({columns}x{rows} tiles)")
    print("This is a sparse override atlas: omitted tiles keep their procedural fallback.")


def make_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Extract Minercraft visual assets and pack editable 16x16 PNG tiles into its existing atlas layout."
    )
    sub = parser.add_subparsers(dest="command", required=True)

    extract = sub.add_parser("extract", help="Extract named PNGs from an atlas exported by the running game.")
    extract.add_argument("--atlas", required=True, help="Exported 256x1024 atlas PNG.")
    extract.add_argument("--slots", required=True, help="JSON containing texture names and atlas indexes.")
    extract.add_argument("--out", required=True, help="Output folder, usually assets/textures.")
    extract.set_defaults(func=command_extract)

    extract_export = sub.add_parser("extract-export", help="Unpack the complete ZIP exported by the running game.")
    extract_export.add_argument("--archive", required=True, help="minercraft-full-texture-export.zip from the browser exporter.")
    extract_export.add_argument("--out", required=True, help="Output folder, e.g. assets/texture-export.")
    extract_export.set_defaults(func=command_extract_export)

    build = sub.add_parser("build", help="Pack edited named PNGs into a sparse atlas patch + manifest.")
    build.add_argument("--source", required=True, help="Folder containing blocks/, items/, and texture-slots.json.")
    build.add_argument("--slots", help="Optional slot JSON path; defaults to SOURCE/texture-slots.json.")
    build.add_argument("--out", required=True, help="Output folder, usually assets/generated.")
    build.add_argument("--resize-nearest", action="store_true", help="Resize wrong-sized images to 16x16 using nearest-neighbour.")
    build.set_defaults(func=command_build)
    return parser


def main() -> None:
    parser = make_parser()
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
