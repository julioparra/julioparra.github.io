"""Refresh the managed TeX file once per calendar month. No external Python dependencies."""
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
import sys
import json
import re
import subprocess
from urllib.parse import urlencode

SCHOLAR = "https://scholar.google.com/citations?user=oASELmIAAAAJ&hl=en"
INSPIRE = "https://inspirehep.net/api/literature"
AUTHOR = "J.Parra.Martinez.1"


def download(url):
    return subprocess.check_output([
        "/usr/bin/curl", "--fail", "--silent", "--show-error", "--location",
        "--proto", "=https", "--max-time", "35", url
    ], timeout=40)


class Profile(HTMLParser):
    """Only collect the author name and the summary table on the public profile."""

    def __init__(self):
        super().__init__()
        self.in_name = self.in_table = False
        self.name = ""
        self.rows = []
        self.cell = None

    def handle_starttag(self, tag, attrs):
        element_id = dict(attrs).get("id")
        if element_id == "gsc_prf_in":
            self.in_name = True
        if tag == "table" and element_id == "gsc_rsb_st":
            self.in_table = True
        if self.in_table:
            if tag == "tr":
                self.rows.append([])
            if tag in ("td", "th"):
                self.cell = ""

    def handle_data(self, data):
        if self.in_name:
            self.name += data
        if self.cell is not None:
            self.cell += data

    def handle_endtag(self, tag):
        if tag == "div":
            self.in_name = False
        if tag in ("td", "th") and self.cell is not None:
            self.rows[-1].append(self.cell.strip())
            self.cell = None
        if tag == "table":
            self.in_table = False


def scholar(page):
    profile = Profile()
    encoding = "latin-1" if b"charset=iso-8859-1" in page[:1024].lower() else "utf-8"
    profile.feed(page.decode(encoding))
    if profile.name.strip() != "Julio Parra-Martinez" or not profile.rows:
        raise ValueError("Google Scholar profile or summary unavailable")
    col = profile.rows[0].index("All")
    rows = {r[0]: r[col] for r in profile.rows[1:]}
    citations = int(rows["Citations"].replace(",", ""))
    h = int(rows["h-index"])
    if not (h > 0 and citations >= h * h):
        raise ValueError("Invalid Scholar figures")
    return {"Citations": citations, "HIndex": h}


def papers(get):
    # Match the arXiv-backed list used by scripts/fetch_papers.py on the website.
    seen, arxiv = set(), set()
    published = prl = cited = preprints = 0
    page, total = 1, None
    while True:
        params = urlencode(dict(q="a " + AUTHOR, sort="mostrecent", size=100, page=page,
            fields="control_number,arxiv_eprints,citation_count,refereed,document_type,publication_info"))
        hits = json.loads(get(INSPIRE + "?" + params))["hits"]
        if total is None:
            total = hits["total"]
        if hits["total"] != total or not hits["hits"]:
            raise ValueError("Incomplete INSPIRE results")
        for hit in hits["hits"]:
            rec = hit["metadata"]
            recid = rec["control_number"]
            if recid in seen:
                raise ValueError("Duplicate INSPIRE record")
            seen.add(recid)
            if not rec.get("arxiv_eprints"):
                continue
            eprint = rec["arxiv_eprints"][0]["value"]
            if eprint in arxiv:
                raise ValueError("Repeated arXiv identifier")
            arxiv.add(eprint)
            journals = {pub["journal_title"] for pub in rec.get("publication_info", [])
                        if pub.get("journal_title")}
            if rec.get("refereed") and "article" in rec["document_type"] and journals:
                published += 1
                cited += rec["citation_count"]
                prl += "Phys.Rev.Lett." in journals
            elif not journals and not rec.get("refereed"):
                preprints += 1
        if len(seen) >= total:
            break
        page += 1
    if len(seen) != total or not (published >= prl > 0 and cited > 0):
        raise ValueError("Invalid INSPIRE totals")
    return {"Articles": published, "PRL": prl, "Preprints": preprints,
            "Average": (cited + published // 2) // published}


def measurements(get=download):
    figures = {**papers(get), **scholar(get(SCHOLAR))}
    figures["Citations"] = figures["Citations"] // 100 * 100
    return figures


def tex(values, day):
    lines = ["% Automatically maintained from INSPIRE and Google Scholar. Edit the prose in main.tex."]
    for name in ("Articles", "PRL", "Preprints", "Average", "Citations", "HIndex"):
        value = values[name]
        if type(value) is not int or value < 0:
            raise ValueError("Expected a non-negative count")
        text = f"{value}+" if name == "Citations" else str(value)
        lines.append(r"\newcommand{\CV%s}{%s}" % (name, text))
    lines.append(r"\newcommand{\CVUpdated}{%s}" % day)
    return "\n".join(lines) + "\n"


def read_tex(text):
    numbers = {name: int(n) for name, n in re.findall(
        r"\\newcommand\{\\CV([a-zA-Z]+)\}\{([0-9]+)\+?\}", text)}
    date = re.search(r"\\newcommand\{\\CVUpdated\}\{(\d{1,2} [A-Z][a-z]+ \d{4})\}", text)
    if not date or tex(numbers, date.group(1)) != text:
        raise ValueError("The generated file was edited. Review it before synchronizing.")
    return numbers, datetime.strptime(date.group(1), "%d %b %Y").date()

def refresh(path, today, get=download):
    old, last = read_tex(path.read_text(encoding="utf-8"))
    if last > today:
        raise ValueError("The CV date is in the future")
    if (last.year, last.month) == (today.year, today.month):
        return False

    current = measurements(get)
    if any(current[key] < 0.9 * old[key] for key in ("Articles", "PRL", "Citations", "HIndex")):
        raise ValueError("Unexpected drop in figures. Check both profiles.")
    # The date is the monthly checkpoint, including months with unchanged totals.
    output = tex(current, today.strftime("%d %b %Y"))
    read_tex(output)
    path.write_text(output, encoding="utf-8")
    return True


if __name__ == "__main__":
    try:
        changed = refresh(Path(sys.argv[1]), datetime.now(timezone.utc).date())
    except Exception as exc:
        # Keep project content and HTTP error bodies out of the public job log.
        sys.exit(f"CV metrics refresh failed ({type(exc).__name__}). Previous figures retained.")
    print("Monthly figures refreshed." if changed else "Figures already checked this month.")
