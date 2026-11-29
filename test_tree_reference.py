"""챗봇 지식자료 TREE-REFERENCE.md가 templates.json과 같은지(어긋나면 챗봇이 틀린 경로를 안내한다)."""
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class TreeReference(unittest.TestCase):
    def test_chatbot_tree_reference_matches_templates(self):
        result = subprocess.run([sys.executable, str(ROOT / 'tools' / 'tree_reference.py'), '--check'], capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == '__main__':
    unittest.main()
