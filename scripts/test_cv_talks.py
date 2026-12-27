from datetime import date
from pathlib import Path
import tempfile
import unittest

import cv_talks as cv


class TalkTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.schedule = Path(folder.name) / "talks.yml"
        self.output = Path(folder.name) / "cv-talks.tex"
        self.schedule.write_text("""
- {date: 2026-12-01, type: conference}
- {date: 2026-12-01, type: workshop, virtual: yes}
- {date: 2026-12-02, type: seminar}
- {date: '2026-12-02', type: colloquium, virtual: yes}
- {date: 2026-12-03, type: lectures}
- {date: 2026-12-04, type: conference, cancelled: true}
# - {date: 2026-12-05, type: workshop}
- {date: 2026-12-27, type: seminar}
- {date: 2027-01-05, type: conference}
""")
        self.output.write_text(cv.tex(1, 1))

    def test_rollover_and_no_op(self):
        def run(day):
            return cv.refresh(self.schedule, self.output, day)
        self.assertTrue(run(date(2026, 12, 27)))
        self.assertEqual(self.output.read_text(), cv.tex(2, 2))
        self.assertTrue(run(date(2026, 12, 28)))
        self.assertEqual(self.output.read_text(), cv.tex(2, 3))
        self.assertIn(r"\newcommand{\CVTotalTalks}{5}", self.output.read_text())
        self.assertFalse(run(date(2027, 1, 5)))
        self.assertTrue(run(date(2027, 1, 6)))
        self.assertEqual(self.output.read_text(), cv.tex(3, 3))

    def test_broken_schedule_keeps_previous_counts(self):
        data = self.schedule.read_text()
        for bad in ["[]", data.replace("seminar", "seminr"), data.replace("true", "'no'")]:
            self.schedule.write_text(bad)
            with self.assertRaises(ValueError):
                cv.refresh(self.schedule, self.output, date(2026, 12, 27))
            self.assertEqual(self.output.read_text(), cv.tex(1, 1))

    def test_preserve_manual_edits(self):
        self.output.write_text("% edited\n")
        with self.assertRaises(ValueError):
            cv.refresh(self.schedule, self.output, date(2026, 12, 27))
        self.assertEqual(self.output.read_text(), "% edited\n")


if __name__ == "__main__":
    unittest.main()
