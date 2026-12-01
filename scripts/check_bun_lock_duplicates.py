#!/usr/bin/env python3
"""Guard wykrywający zduplikowane klucze w `frontend/bun.lock` (JSONC)."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

_STRING_OR_COMMENT_RE = re.compile(
    r'("(?:\\.|[^"\\])*")|(//[^\n]*|/\*[\s\S]*?\*/)',
)
_STRING_OR_TRAILING_COMMA_RE = re.compile(
    r'("(?:\\.|[^"\\])*")|,(?=\s*[}\]])',
)
_DEFAULT_LOCKFILE = Path(__file__).resolve().parents[1] / "frontend" / "bun.lock"


def strip_jsonc(raw: str) -> str:
    """Usuwa komentarze i końcowe przecinki z JSONC bez naruszania stringów."""
    without_comments = _STRING_OR_COMMENT_RE.sub(
        lambda m: m.group(1) if m.group(1) is not None else "",
        raw,
    )
    return _STRING_OR_TRAILING_COMMA_RE.sub(
        lambda m: m.group(1) if m.group(1) is not None else "",
        without_comments,
    )


def find_duplicate_keys(raw: str) -> list[str]:
    """Zwraca listę zduplikowanych kluczy wykrytych na dowolnym poziomie JSONC."""
    duplicates: list[str] = []
    seen_duplicates: set[str] = set()

    def _check_pairs(pairs: list[tuple[str, object]]) -> dict[str, object]:
        seen: set[str] = set()
        obj: dict[str, object] = {}
        for key, value in pairs:
            if key in seen and key not in seen_duplicates:
                seen_duplicates.add(key)
                duplicates.append(key)
            seen.add(key)
            obj[key] = value
        return obj

    json.loads(strip_jsonc(raw), object_pairs_hook=_check_pairs)
    return duplicates


def check_file(path: Path) -> list[str]:
    """Sprawdza pojedynczy plik `bun.lock` i zwraca listę komunikatów błędów."""
    try:
        content = path.read_text(encoding="utf-8")
    except OSError as exc:
        return [f"Nie można odczytać pliku {path}: {exc}"]

    try:
        duplicates = find_duplicate_keys(content)
    except json.JSONDecodeError as exc:
        return [f"Niepoprawny format JSONC w {path}: {exc}"]

    return [
        f"Zduplikowany klucz w {path}: {key}" for key in duplicates
    ]


def main(argv: list[str] | None = None) -> int:
    """Punkt wejścia CLI — weryfikuje podane pliki lub domyślny `frontend/bun.lock`."""
    args = sys.argv[1:] if argv is None else argv
    targets = [Path(arg) for arg in args] if args else [_DEFAULT_LOCKFILE]

    errors: list[str] = []
    for target in targets:
        errors.extend(check_file(target))

    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
