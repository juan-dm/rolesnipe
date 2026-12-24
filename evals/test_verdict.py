"""Tests for verdict.py. Run: python3 -m unittest discover evals"""

import unittest

from verdict import verdict

RULES = {"level": 46, "role_family": 40, "languages_required": 24, "all three": 19}


class VerdictTest(unittest.TestCase):
    def passes(self, **changes) -> bool:
        model = {"level": 47, "role_family": 39, "languages_required": 25, "all three": 20, **changes}
        return all(verdict(model, RULES).values())

    def test_just_enough_passes(self):
        self.assertTrue(self.passes())

    def test_a_tie_or_two_fewer_on_role_family_fails(self):
        self.assertFalse(self.passes(level=46))
        self.assertFalse(self.passes(languages_required=24))
        self.assertFalse(self.passes(role_family=38))
        self.assertFalse(verdict({**RULES, "level": 47, "languages_required": 25}, RULES)["all three"])


if __name__ == "__main__":
    unittest.main()
