"""Extract Paradigm: Reboot title texts and unlock descriptions into data/title_texts.json.

Usage:
    python scripts/process_titles_data.py <path-to-ipa|apk|xapk|resources.assets|data-dir|translation.csv>
    python scripts/process_titles_data.py  # merges data/translation.json hotfix overrides into existing title_texts.json
"""

import csv
import io
import json
import sys
import tempfile
import zipfile
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
OUT_PATH = DATA_DIR / "title_texts.json"
HOTFIX_PATH = DATA_DIR / "translation.json"

LANGS = ("en", "zh", "tc", "jp")
TITLE_PREFIX = "achv_title__"
WAY_PREFIX = "achv_title_way__"


def extract_csv_from_unity(path: Path) -> str:
    import UnityPy

    env = UnityPy.load(str(path))
    for obj in env.objects:
        if obj.type.name != "TextAsset":
            continue
        try:
            data = obj.read()
        except Exception:
            continue
        if getattr(data, "name", "") != "translation":
            continue
        script = data.m_Script
        return script if isinstance(script, str) else bytes(script).decode("utf-8", "replace")
    raise RuntimeError(f"Could not find 'translation' TextAsset in {path}")


def extract_csv_from_archive(archive_path: Path) -> str:
    with zipfile.ZipFile(archive_path) as zf:
        names = zf.namelist()
        res_name = next((n for n in names if n.endswith("/resources.assets") or n == "resources.assets"), None)
        if res_name:
            with tempfile.TemporaryDirectory(prefix="paradigm-titles-", ignore_cleanup_errors=True) as tmp:
                out = Path(tmp) / "resources.assets"
                out.write_bytes(zf.read(res_name))
                return extract_csv_from_unity(out)

        # Handle XAPK / split APK bundles containing an inner APK with assets/bin/Data/resources.assets
        for inner in names:
            if not inner.lower().endswith(".apk"):
                continue
            with tempfile.TemporaryDirectory(prefix="paradigm-xapk-", ignore_cleanup_errors=True) as tmp:
                inner_apk = Path(tmp) / Path(inner).name
                inner_apk.write_bytes(zf.read(inner))
                try:
                    return extract_csv_from_archive(inner_apk)
                except RuntimeError:
                    continue

    raise RuntimeError(f"Could not locate resources.assets inside {archive_path}")


def load_translation_csv(source: Path) -> str:
    if source.is_dir():
        res = source / "resources.assets"
        if not res.exists():
            matches = list(source.rglob("resources.assets"))
            if not matches:
                raise FileNotFoundError(f"No resources.assets found under {source}")
            res = matches[0]
        return extract_csv_from_unity(res)

    suffix = source.suffix.lower()
    if suffix == ".csv":
        return source.read_text(encoding="utf-8-sig")
    if suffix in (".ipa", ".apk", ".xapk", ".zip"):
        return extract_csv_from_archive(source)
    return extract_csv_from_unity(source)


def parse_translation_csv(csv_text: str) -> dict:
    reader = csv.DictReader(io.StringIO(csv_text))
    if not reader.fieldnames:
        return {}
    key_col = reader.fieldnames[0]
    titles: dict[str, dict] = {}

    for row in reader:
        key = (row.get(key_col) or "").strip()
        if key.startswith(TITLE_PREFIX):
            tid = key[len(TITLE_PREFIX):]
            field = "text"
        elif key.startswith(WAY_PREFIX):
            tid = key[len(WAY_PREFIX):]
            field = "way"
        else:
            continue
        if not tid:
            continue

        localized = {lang: (row.get(lang) or "").strip() for lang in LANGS if (row.get(lang) or "").strip()}
        if not localized:
            continue
        titles.setdefault(tid, {})[field] = localized

    return titles


def apply_hotfix_translations(titles: dict, hotfix_path: Path) -> int:
    if not hotfix_path.exists():
        return 0
    try:
        hotfix = json.loads(hotfix_path.read_text(encoding="utf-8"))
    except Exception:
        return 0
    if not isinstance(hotfix, dict):
        return 0

    applied = 0
    for lang, mapping in hotfix.items():
        if lang not in LANGS or not isinstance(mapping, dict):
            continue
        for key, value in mapping.items():
            if not isinstance(value, str) or not value.strip():
                continue
            if key.startswith(TITLE_PREFIX):
                tid, field = key[len(TITLE_PREFIX):], "text"
            elif key.startswith(WAY_PREFIX):
                tid, field = key[len(WAY_PREFIX):], "way"
            else:
                continue
            if not tid:
                continue
            titles.setdefault(tid, {}).setdefault(field, {})[lang] = value.strip()
            applied += 1
    return applied


def main():
    if len(sys.argv) >= 2:
        source = Path(sys.argv[1])
        if not source.exists():
            raise SystemExit(f"Input path does not exist: {source}")
        csv_text = load_translation_csv(source)
        titles = parse_translation_csv(csv_text)
    elif OUT_PATH.exists():
        titles = json.loads(OUT_PATH.read_text(encoding="utf-8"))
    else:
        raise SystemExit(
            "Usage: python scripts/process_titles_data.py <path-to-ipa|apk|xapk|resources.assets|data-dir|translation.csv>"
        )

    hotfix_applied = apply_hotfix_translations(titles, HOTFIX_PATH)
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(titles, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"updated {OUT_PATH} ({len(titles)} titles, {hotfix_applied} hotfix overrides applied)")


if __name__ == "__main__":
    main()
