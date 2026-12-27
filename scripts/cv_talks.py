"""Generate the short CV's talk counts from the Jekyll schedule."""
from collections import Counter
from datetime import date, datetime
from pathlib import Path
import re
import sys
from zoneinfo import ZoneInfo

import yaml


def counts(events, today):
    totals = Counter()
    for event in events:
        kind = event["type"]
        if kind not in {"conference", "workshop", "seminar", "colloquium", "lectures"}:
            raise ValueError(f"Unknown talk type: {kind}")
        cancelled = event.get("cancelled", False)
        if not isinstance(cancelled, bool):
            raise ValueError("Use a boolean for cancelled")
        # A talk stays upcoming through its date, as in _includes/talks-data.html.
        day = date.fromisoformat(str(event["date"]))
        if day < today and not cancelled and kind != "lectures":
            totals[kind] += 1
    conferences = totals["conference"] + totals["workshop"]
    seminars = totals["seminar"] + totals["colloquium"]
    if not conferences or not seminars:
        raise ValueError("Incomplete talk archive")
    return conferences, seminars


def tex(conferences, seminars):
    # Only numbers enter TeX. Keep the sentence itself editable in Overleaf.
    return (
        "% Generated from _data/talks.yml. Edit the prose in main.tex.\n"
        rf"\newcommand{{\CVTotalTalks}}{{{conferences + seminars}}}" "\n"
        rf"\newcommand{{\CVConferenceTalks}}{{{conferences}}}" "\n"
        rf"\newcommand{{\CVSeminarsAndColloquia}}{{{seminars}}}" "\n"
    )


def refresh(schedule, output, today):
    values = counts(yaml.safe_load(schedule.read_text(encoding="utf-8")), today)
    old = output.read_text(encoding="utf-8")
    numbers = re.findall(r"\{([0-9]+)\}", old)
    if len(numbers) != 3 or old != tex(int(numbers[1]), int(numbers[2])):
        raise ValueError("The generated talk counts were edited")
    new = tex(*values)
    if new == old:
        return False
    output.write_text(new, encoding="utf-8")
    return True


if __name__ == "__main__":
    try:
        changed = refresh(Path(sys.argv[1]), Path(sys.argv[2]),
                          datetime.now(ZoneInfo("Europe/Paris")).date())
    except Exception as exc:
        sys.exit(f"CV talk count refresh failed ({type(exc).__name__}).")
    print("Talk totals updated." if changed else "Talk totals already current.")
