#!/usr/bin/env python3
"""Fetch public LeetCode profile stats & multi-year submission calendars into assets/data/leetcode.json."""

from __future__ import annotations

import datetime as dt
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

USERNAME = "nitish1101"
API_URL = "https://leetcode.com/graphql"
OUT_PATH = Path(__file__).resolve().parent.parent / "assets" / "data" / "leetcode.json"

YEARS_QUERY = """
query($u: String!) {
  matchedUser(username: $u) {
    username
    profile {
      ranking
    }
    submitStatsGlobal {
      acSubmissionNum {
        difficulty
        count
      }
    }
    userCalendar {
      activeYears
      streak
      totalActiveDays
    }
  }
}
"""


def post_graphql(query: str, variables: dict) -> dict:
    payload = json.dumps({"query": query, "variables": variables}).encode("utf-8")
    req = urllib.request.Request(
        API_URL,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Referer": "https://leetcode.com",
            "User-Agent": "Mozilla/5.0 (compatible; nitish1101-portfolio-sync/1.0)",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    if data.get("errors"):
        raise RuntimeError(f"GraphQL error: {data['errors']}")
    return data["data"]


def fetch_snapshot(username: str) -> dict:
    base = post_graphql(YEARS_QUERY, {"u": username})["matchedUser"]
    if not base:
        raise RuntimeError(f"LeetCode user not found: {username}")

    active_years = sorted(base["userCalendar"]["activeYears"], reverse=True)
    solved_map = {
        row["difficulty"].lower(): int(row["count"])
        for row in base["submitStatsGlobal"]["acSubmissionNum"]
    }

    # Fetch each active year's submission calendar in one batched query
    aliases = "\n".join(
        f'y{yr}: userCalendar(year: {yr}) {{ streak totalActiveDays submissionCalendar }}'
        for yr in active_years
    )
    cal_query = f"query($u: String!) {{ matchedUser(username: $u) {{ {aliases} }} }}"
    cal_data = post_graphql(cal_query, {"u": username})["matchedUser"]

    years_out: dict[str, dict] = {}
    total_all_years = 0
    for yr in active_years:
        cal = cal_data[f"y{yr}"]
        raw_map = json.loads(cal["submissionCalendar"] or "{}")
        daily: dict[str, int] = {}
        for ts_str, count in raw_map.items():
            date_key = dt.datetime.fromtimestamp(int(ts_str), tz=dt.timezone.utc).strftime("%Y-%m-%d")
            daily[date_key] = daily.get(date_key, 0) + int(count)
        yr_total = sum(daily.values())
        total_all_years += yr_total
        years_out[str(yr)] = {
            "totalSubmissions": yr_total,
            "activeDays": int(cal["totalActiveDays"]),
            "maxStreak": int(cal["streak"]),
            "days": dict(sorted(daily.items())),
        }

    return {
        "username": base["username"],
        "profileUrl": f"https://leetcode.com/u/{base['username']}/",
        "updatedAt": dt.datetime.now(tz=dt.timezone.utc).strftime("%Y-%m-%d"),
        "ranking": int(base["profile"]["ranking"] or 0),
        "solved": {
            "all": solved_map.get("all", 0),
            "easy": solved_map.get("easy", 0),
            "medium": solved_map.get("medium", 0),
            "hard": solved_map.get("hard", 0),
        },
        "totalSubmissionsAllYears": total_all_years,
        "activeYears": active_years,
        "years": years_out,
    }


def main() -> int:
    try:
        snapshot = fetch_snapshot(USERNAME)
    except (urllib.error.URLError, TimeoutError, RuntimeError, KeyError, json.JSONDecodeError) as exc:
        print(f"Skipping LeetCode snapshot refresh: {exc}", file=sys.stderr)
        return 1

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(snapshot, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_PATH} ({snapshot['solved']['all']} solved, {len(snapshot['activeYears'])} years)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
