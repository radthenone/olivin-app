"""Testy strukturalne workflow Maestro w CI (ticket #389).

Uruchomienie lokalnie bez instalacji pakietów (PyYAML jest w systemowym Pythonie):
    PYTHONDONTWRITEBYTECODE=1 /usr/bin/python3 scripts/tests/test_mobile_e2e_workflow.py
"""

import unittest
from pathlib import Path

import yaml

REPO_ROOT = Path(__file__).resolve().parents[2]
WORKFLOW_PATH = REPO_ROOT / ".github" / "workflows" / "mobile-e2e.yml"
RESET_FLOW_PATH = (
    REPO_ROOT / "frontend" / "mobile" / ".maestro" / "password-reset-by-code.yaml"
)
HOST_MAILHOG_URL = "http://localhost:8025"
EMULATOR_ACTION_PREFIX = "reactivecircus/android-emulator-runner@"


def index_of(steps, predicate):
    """Zwraca indeks pierwszego kroku spełniającego warunek albo -1.

    Args:
        steps: Lista kroków joba wczytana z YAML.
        predicate: Funkcja zwracająca True dla szukanego kroku.

    Returns:
        int: Indeks kroku albo -1, gdy takiego kroku nie ma.
    """
    for index, step in enumerate(steps):
        if predicate(step):
            return index
    return -1


class MobileE2EWorkflowTest(unittest.TestCase):
    """Kontrakt workflow `mobile-e2e.yml` wynikający z kryteriów #389."""

    @classmethod
    def setUpClass(cls):
        """Wczytuje workflow raz dla wszystkich testów klasy."""
        with WORKFLOW_PATH.open(encoding="utf-8") as handle:
            cls.workflow = yaml.safe_load(handle)
        cls.job = cls.workflow["jobs"]["maestro"]
        cls.steps = cls.job["steps"]

    def run_text(self):
        """Zwraca wszystkie polecenia `run` joba jako jeden tekst.

        Returns:
            str: Polecenia kroków połączone znakiem nowej linii.
        """
        return "\n".join(step.get("run", "") for step in self.steps)

    def emulator_index(self):
        """Zwraca indeks kroku uruchamiającego emulator Androida.

        Returns:
            int: Indeks kroku z akcją emulatora.
        """
        index = index_of(
            self.steps,
            lambda step: step.get("uses", "").startswith(EMULATOR_ACTION_PREFIX),
        )
        self.assertNotEqual(index, -1, "brak kroku z emulatorem Androida")
        return index

    def test_triggers_are_path_filtered_scheduled_and_manual(self):
        """Job startuje przy zmianach mobilnych, z harmonogramu albo ręcznie."""
        # PyYAML czyta klucz `on` jako wartość logiczną True.
        triggers = self.workflow.get("on", self.workflow.get(True))
        paths = triggers["pull_request"]["paths"]
        self.assertIn("frontend/mobile/**", paths)
        self.assertIn("frontend/packages/features/**", paths)
        self.assertIn("schedule", triggers)
        self.assertIn("workflow_dispatch", triggers)
        self.assertNotIn("push", triggers)

    def test_backend_starts_with_mailhog_profile(self):
        """Backend stawiany jest profilem `backend`, który zawiera MailHoga."""
        self.assertIn("docker compose --profile backend up -d --wait", self.run_text())

    def test_test_account_is_created_in_backend_container(self):
        """Konto testowe zakładane jest w kontenerze Django przez `manage.py shell`."""
        text = self.run_text()
        self.assertIn("olivin-django", text)
        self.assertIn("manage.py shell", text)

    def test_release_apk_is_built_before_emulator_starts(self):
        """APK release (z wbudowanym bundlem JS) powstaje przed startem emulatora."""
        build_index = index_of(
            self.steps, lambda step: "assembleRelease" in step.get("run", "")
        )
        self.assertNotEqual(build_index, -1, "brak budowy APK release")
        self.assertLess(build_index, self.emulator_index())

    def test_e2e_apk_allows_cleartext_http_between_prebuild_and_build(self):
        """Release APK e2e dopuszcza HTTP do backendu, a krok działa po prebuildzie i przed budową."""
        prebuild_index = index_of(
            self.steps, lambda step: "bun run prebuild:android" in step.get("run", "")
        )
        cleartext_index = index_of(
            self.steps,
            lambda step: 'usesCleartextTraffic="true"' in step.get("run", ""),
        )
        build_index = index_of(
            self.steps, lambda step: "assembleRelease" in step.get("run", "")
        )
        self.assertNotEqual(prebuild_index, -1, "brak kroku prebuild Androida")
        self.assertNotEqual(cleartext_index, -1, "brak kroku z usesCleartextTraffic")
        self.assertLess(prebuild_index, cleartext_index)
        self.assertLess(cleartext_index, build_index)

    def backend_start_command(self):
        """Zwraca polecenie startu backendu z kroku `Start backend with MailHog`.

        Returns:
            str: Zawartość pola `run` kroku startu backendu.
        """
        index = index_of(
            self.steps, lambda step: step.get("name") == "Start backend with MailHog"
        )
        self.assertNotEqual(index, -1, "brak kroku startu backendu")
        return self.steps[index]["run"]

    def test_backend_start_skips_libretranslate_dependency(self):
        """Start backendu używa --no-deps i pomija LibreTranslate, bo jego healthcheck pada w CI."""
        command = self.backend_start_command()
        self.assertIn("--no-deps", command)
        self.assertNotIn("olivin-libretranslate", command)
        self.assertIn("olivin-django", command)

    def test_backend_start_services_exist_in_compose(self):
        """Każda usługa wymieniona przy starcie backendu istnieje w docker-compose.yml."""
        command = self.backend_start_command()
        self.assertIn("--no-deps", command)
        services = command.split("--no-deps", 1)[1].replace("\\", " ").split()
        with (REPO_ROOT / "docker-compose.yml").open(encoding="utf-8") as handle:
            compose = yaml.safe_load(handle)
        for service in services:
            self.assertIn(service, compose["services"])

    def test_maestro_runs_whole_flow_directory_with_artifact_dirs(self):
        """Maestro uruchamia katalog `.maestro/` z katalogami artefaktów."""
        script = self.emulator_script_body()
        self.assertIn("maestro test", script)
        self.assertIn(".maestro/", script)
        self.assertIn("--debug-output", script)
        self.assertIn('-e MAILHOG_URL="$MAILHOG_URL"', script)

    def test_emulator_script_is_one_line_calling_repo_script(self):
        """Blok script: to jedna linia z plikiem bash z repo, bo runner odpala każdą linię osobno."""
        script = self.steps[self.emulator_index()]["with"]["script"]
        lines = [line for line in script.splitlines() if line.strip()]
        self.assertEqual(len(lines), 1, "blok script: musi mieć dokładnie jedną linię")
        command = lines[0].split()
        self.assertEqual(command[0], "bash")
        path = REPO_ROOT / command[1]
        self.assertTrue(path.is_file(), f"brak skryptu {command[1]}")
        body = path.read_text(encoding="utf-8")
        self.assertTrue(body.startswith("#!/usr/bin/env bash\n"))
        self.assertIn("set -euo pipefail", body)

    def emulator_script_body(self):
        """Zwraca treść skryptu wywoływanego przez krok emulatora.

        Returns:
            str: Zawartość pliku wskazanego w bloku `script:`.
        """
        script = self.steps[self.emulator_index()]["with"]["script"]
        return (REPO_ROOT / script.split()[1]).read_text(encoding="utf-8")

    def test_maestro_debug_output_dir_is_uploaded_as_artifact(self):
        """Maestro zapisuje logi i zrzuty w katalogu --debug-output, który idzie do artefaktu."""
        script = self.emulator_script_body()
        self.assertNotIn("--test-output-dir", script)
        self.assertIn('--debug-output "$RUNNER_TEMP/maestro-debug"', script)
        upload = next(
            step
            for step in self.steps
            if step.get("uses", "").startswith("actions/upload-artifact@")
        )
        self.assertIn("${{ runner.temp }}/maestro-debug/", upload["with"]["path"])

    def test_artifacts_are_uploaded_only_on_failure(self):
        """Logi i nagrania trafiają do artefaktów tylko przy porażce joba."""
        uploads = [
            step
            for step in self.steps
            if step.get("uses", "").startswith("actions/upload-artifact@")
        ]
        self.assertTrue(
            any(step.get("if") == "failure()" for step in uploads),
            "brak kroku uploadu artefaktów z warunkiem failure()",
        )

    def test_mailhog_url_points_to_runner_host(self):
        """`MAILHOG_URL` wskazuje host runnera, nie adres emulatora `10.0.2.2`."""
        self.assertEqual(self.job["env"]["MAILHOG_URL"], HOST_MAILHOG_URL)

    def test_reset_flow_defaults_to_host_mailhog(self):
        """Flow resetu hasła ma domyślny `MAILHOG_URL` na hoście."""
        with RESET_FLOW_PATH.open(encoding="utf-8") as handle:
            header = next(yaml.safe_load_all(handle))
        self.assertEqual(header["env"]["MAILHOG_URL"], HOST_MAILHOG_URL)


if __name__ == "__main__":
    unittest.main()
