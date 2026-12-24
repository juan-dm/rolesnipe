"""Tests for verdict.py. Run: python3 -m unittest discover evals"""

import unittest

from verdict import MODEL, TEST_COLUMNS, test_tables, verdict, wrong_jobs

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


def listing(job_id: int, **fields) -> dict:
    return {"job_id": job_id, "level": "junior", "role_family": "swe", "cities": [], "languages_required": ["en"], "stack": [],
            "grad_year_min": None, "grad_year_max": None, "visa_sponsorship": "not_stated", **fields}


class TestSetTest(unittest.TestCase):
    LABELS = [listing(1), listing(2), listing(3, level="other")]
    RULES = {1: listing(1, level="other"), 2: listing(2, languages_required=[]), 3: listing(3)}
    LLAMA = {1: listing(1), 2: listing(2, role_family="ai"), 3: listing(3, level="other")}

    def test_hidden_and_shown_jobs(self):
        wrong = wrong_jobs(self.LABELS, self.RULES)
        self.assertEqual((wrong["hidden"], wrong["shown"], wrong["all three"]), ({1}, {3}, {1, 2, 3}))
        failed = {**self.LLAMA, 1: {"job_id": 1, "error": "bad JSON", "level": None}}
        self.assertEqual(wrong_jobs(self.LABELS, failed)["hidden"], {1})

    def test_tables_count_who_alone_is_right(self):
        text = test_tables(self.LABELS, {name: self.LLAMA if name == MODEL else self.RULES for name in TEST_COLUMNS})
        self.assertIn("| Level | 33% (1) | 33% (1) | 33% (1) | 100% (3) | 33% (1) |", text)
        self.assertIn("| Level | 2 | 0 | +2 |", text)
        self.assertIn("| Role family | 0 | 1 | -1 |", text)
        self.assertIn("| Stack | not read | not read |", text)


if __name__ == "__main__":
    unittest.main()
