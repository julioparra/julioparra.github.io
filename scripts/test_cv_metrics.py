from datetime import date
import json
from pathlib import Path
import tempfile
import unittest

import cv_metrics as cv


class MetricsTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.file = Path(folder.name) / "forecast.tex"
        self.data = dict(Articles=1, PRL=1, Preprints=1, Average=91, Citations=4300, HIndex=32)
        self.original = cv.tex(self.data, "27 Dec 2026")
        self.file.write_text(self.original)

    def fetch(self, url):
        if url == cv.SCHOLAR:
            return b"""<div id="gsc_prf_in">Julio Parra-Martinez</div>
            <table id="gsc_rsb_st"><tr><th></th><th>All</th><th>Since 2022</th></tr>
            <tr><td>Citations</td><td>4,337</td><td>3100</td></tr>
            <tr><td>h-index</td><td>32</td><td>30</td></tr></table>"""
        records = [
            dict(control_number=1, arxiv_eprints=[dict(value="1")], citation_count=91,
                 publication_info=[dict(journal_title="Phys.Rev.Lett.")],
                 document_type=["article"], refereed=True),
            dict(control_number=2, arxiv_eprints=[dict(value="2")]),
            dict(control_number=3, document_type=["thesis"])
        ]
        return json.dumps({"hits": {"total": len(records), "hits": [{"metadata": r} for r in records]}})

    def test_rounding(self):
        for exact, lower in [(4300, 4300), (4337, 4300), (4399, 4300), (4400, 4400)]:
            def fixture(url):
                return self.fetch(url).replace(b"4,337", str(exact).encode()) if url == cv.SCHOLAR else self.fetch(url)
            values = cv.measurements(fixture)
            self.assertEqual(values, dict(self.data, Citations=lower))
            self.assertIn("{%d+}" % lower, cv.tex(values, "01 Jan 2027"))

    def test_daily_run_uses_month_checkpoint(self):
        self.assertFalse(cv.refresh(self.file, date(2026, 12, 31), self.fail))
        self.assertTrue(cv.refresh(self.file, date(2027, 1, 2), self.fetch))
        self.assertEqual(cv.read_tex(self.file.read_text()), (self.data, date(2027, 1, 2)))
        self.assertFalse(cv.refresh(self.file, date(2027, 1, 31), self.fail))

    def test_unavailable_source_preserves_all_fields(self):
        for source in [b"{}", b"Access denied"]:
            with self.assertRaises((KeyError, ValueError)):
                cv.refresh(self.file, date(2027, 1, 1),
                           lambda url: source if url == cv.SCHOLAR else self.fetch(url))
            self.assertEqual(self.file.read_text(), self.original)

    def test_manual_changes_are_preserved(self):
        modified = self.original + "% Manual comment\n"
        self.file.write_text(modified)
        with self.assertRaises(ValueError):
            cv.refresh(self.file, date(2027, 1, 1), self.fetch)
        self.assertEqual(self.file.read_text(), modified)


if __name__ == "__main__":
    unittest.main()
