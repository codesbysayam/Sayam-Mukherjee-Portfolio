import contextlib
import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[2] / "tools" / "python" / "portfolio_data_validator.py"
SPEC = importlib.util.spec_from_file_location("portfolio_data_validator", MODULE_PATH)
validator = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(validator)


class PortfolioValidatorTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self.temp_dir.name)
        self.projects = self.root / "projects.ts"
        self.github = self.root / "github.json"
        self.metadata = self.root / "metadata.json"
        self.firebase = self.root / "firebase.json"
        self.projects.write_text(
            'export const PROJECTS: ProjectItem[] = [\\n'
            '  {\\n'
            '    id: "demo",\\n'
            '    title: "Demo Project",\\n'
            '    shortDescription: "A valid project.",\\n'
            '    tags: ["TypeScript"],\\n'
            '    githubUrl: "https://github.com/example/demo",\\n'
            '  }\\n'
            '];\\n',
            encoding="utf-8",
        )
        self.github.write_text(json.dumps({"repositories": [{"name": "demo", "html_url": "https://github.com/example/demo"}]}), encoding="utf-8")
        self.metadata.write_text(json.dumps({"name": "Portfolio", "description": "Engineering portfolio"}), encoding="utf-8")
        self.firebase.write_text(json.dumps({"projectId": "demo-project", "apiKey": "public-test-key"}), encoding="utf-8")

    def tearDown(self):
        self.temp_dir.cleanup()

    def validate(self):
        with contextlib.redirect_stdout(io.StringIO()):
            return validator.run_validation(
                str(self.projects), str(self.github), str(self.metadata), str(self.firebase)
            )

    def test_valid_inputs_pass(self):
        self.assertTrue(self.validate())

    def test_github_root_array_fails_without_crashing(self):
        self.github.write_text("[]", encoding="utf-8")
        self.assertFalse(self.validate())

    def test_github_repositories_must_be_array(self):
        self.github.write_text(json.dumps({"repositories": {}}), encoding="utf-8")
        self.assertFalse(self.validate())

    def test_repository_entries_must_be_objects(self):
        self.github.write_text(json.dumps({"repositories": ["not-an-object"]}), encoding="utf-8")
        self.assertFalse(self.validate())

    def test_metadata_root_must_be_object(self):
        self.metadata.write_text("[]", encoding="utf-8")
        self.assertFalse(self.validate())

    def test_metadata_required_fields_must_be_non_empty_strings(self):
        self.metadata.write_text(json.dumps({"name": [], "description": "ok"}), encoding="utf-8")
        self.assertFalse(self.validate())

    def test_firebase_root_must_be_object(self):
        self.firebase.write_text('"not-an-object"', encoding="utf-8")
        self.assertFalse(self.validate())

    def test_invalid_json_fails_cleanly(self):
        self.github.write_text("{broken", encoding="utf-8")
        self.assertFalse(self.validate())


if __name__ == "__main__":
    unittest.main()
