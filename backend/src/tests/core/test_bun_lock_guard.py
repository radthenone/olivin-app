"""Testy guarda wykrywającego zduplikowane klucze w `frontend/bun.lock` (#476)."""

from __future__ import annotations

import runpy
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[4]
SCRIPT_PATH = REPO_ROOT / "scripts" / "check_bun_lock_duplicates.py"
REPO_BUN_LOCK = REPO_ROOT / "frontend" / "bun.lock"


def _run_guard(
    monkeypatch: pytest.MonkeyPatch,
    args: list[str],
) -> int:
    """Uruchamia skrypt guarda przez `runpy` z podanymi argumentami CLI."""
    monkeypatch.setattr(sys, "argv", [str(SCRIPT_PATH), *args])
    try:
        runpy.run_path(str(SCRIPT_PATH), run_name="__main__")
    except SystemExit as exc:
        return int(exc.code) if exc.code is not None else 0
    return 0


class TestBunLockDuplicatesGuard:
    """Weryfikacja wykrywania duplikatów kluczy w plikach JSONC (`bun.lock`)."""

    def test_valid_jsonc_lockfile_exits_zero(
        self,
        tmp_path: Path,
        monkeypatch: pytest.MonkeyPatch,
        capsys: pytest.CaptureFixture[str],
    ):
        """Poprawny `bun.lock` z trailing commas i komentarzami kończy się kodem 0."""
        lockfile = tmp_path / "bun.lock"
        lockfile.write_text(
            """{
  // komentarz jednoliniowy
  "lockfileVersion": 1,
  "workspaces": {
    "": {
      "name": "frontend, }",
    },
  },
  /* komentarz wieloliniowy */
  "packages": {
    "zod": ["zod@4.6.7", "", {}, "sha512-abc"],
  },
}
""",
            encoding="utf-8",
        )

        exit_code = _run_guard(monkeypatch, [str(lockfile)])
        captured = capsys.readouterr()

        assert exit_code == 0
        assert captured.err == ""

    def test_duplicate_key_in_packages_exits_nonzero_and_prints_key(
        self,
        tmp_path: Path,
        monkeypatch: pytest.MonkeyPatch,
        capsys: pytest.CaptureFixture[str],
    ):
        """Duplikat w `packages` kończy się kodem != 0 i wypisuje nazwę klucza."""
        duplicate_key = "@tanstack/query-devtools/@tanstack/query-core"
        lockfile = tmp_path / "bun.lock"
        lockfile.write_text(
            f"""{{
  "lockfileVersion": 1,
  "packages": {{
    "{duplicate_key}": ["pkg@1.0.0", "", {{}}, "sha512-1"],
    "zod": ["zod@4.6.7", "", {{}}, "sha512-2"],
    "{duplicate_key}": ["pkg@1.0.1", "", {{}}, "sha512-3"],
  }},
}}
""",
            encoding="utf-8",
        )

        exit_code = _run_guard(monkeypatch, [str(lockfile)])
        captured = capsys.readouterr()
        output = f"{captured.out}\n{captured.err}"

        assert exit_code != 0
        assert duplicate_key in output

    def test_duplicate_key_at_top_level_exits_nonzero(
        self,
        tmp_path: Path,
        monkeypatch: pytest.MonkeyPatch,
        capsys: pytest.CaptureFixture[str],
    ):
        """Duplikat na poziomie głównym kończy się kodem != 0 i wypisuje klucz."""
        lockfile = tmp_path / "bun.lock"
        lockfile.write_text(
            """{
  "lockfileVersion": 1,
  "lockfileVersion": 2,
}
""",
            encoding="utf-8",
        )

        exit_code = _run_guard(monkeypatch, [str(lockfile)])
        captured = capsys.readouterr()
        output = f"{captured.out}\n{captured.err}"

        assert exit_code != 0
        assert "lockfileVersion" in output

    def test_repo_bun_lock_passes_guard(
        self,
        monkeypatch: pytest.MonkeyPatch,
    ):
        """Obecny `frontend/bun.lock` w repozytorium przechodzi guarda z kodem 0."""
        assert REPO_BUN_LOCK.is_file()
        exit_code = _run_guard(monkeypatch, [str(REPO_BUN_LOCK)])

        assert exit_code == 0
