#!/usr/bin/env python3
"""Export iPhone app usage from this Mac and publish it to the site.

iOS has no Screen Time export, and on macOS 15 the Screen Time store
(RMAdminStore-Local.sqlite) is locked even against Full Disk Access. But
Biome, the system's activity log, syncs the iPhone's "which app is in front"
stream to the Mac:

    ~/Library/Biome/streams/restricted/App.InFocus/remote/<device-uuid>/<files>

Each file is SEGB v2: a 32-byte header ("SEGB", record count, creation time,
padding), protobuf records each prefixed by 8 bytes (crc32 + 4 unknown) and
padded to 4 bytes, and an index growing backwards from the end of the file,
one 16-byte entry per record (uint32 end offset measured from the end of the
header, uint32 state, float64 time). Record fields, confirmed against real
iPhone data (Nov 2026, macOS 15.7):
    2  varint   1 = an app, 3 = system UI (app library, control center)
    3  varint   1 = came to the front, 0 = left it
    4  double   event time, seconds since 2001-01-01 (Apple epoch)
    6  string   bundle id
Usage = each app's "came to front" paired with its next "left".
Reading ~/Library/Biome needs Full Disk Access.

Usage:
    sync.py --inspect        show devices found and the latest decoded events
    sync.py --dry-run        build the JSON and print a summary, change nothing
    sync.py                  build, merge, commit and push if anything changed

Only the last WINDOW_DAYS days are kept, so screentime/data.json stays small.
Standard library only.
"""

import argparse
import json
import os
import re
import struct
import subprocess
import sys
import time
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path

WINDOW_DAYS = 30
TOP_APPS_PER_DAY = 25
APPLE_EPOCH = 978307200  # 2001-01-01 in Unix seconds
# Longest a single focus interval may count for. Guards against a missing
# "left" event (e.g. phone locked mid-app) turning into hours of fake usage.
MAX_INTERVAL = 3 * 3600

BIOME_REMOTE = Path(
    os.environ.get(
        "SCREENTIME_BIOME",
        Path.home() / "Library/Biome/streams/restricted/App.InFocus/remote",
    )
)
# Set to the remote folder's UUID to skip auto-detection.
DEVICE_ID = os.environ.get("SCREENTIME_DEVICE_ID")
# Bundle ids that only exist on iOS: used to tell the iPhone's folder from a Mac's.
IOS_MARKERS = {"com.apple.mobilesafari", "com.apple.MobileSMS", "com.apple.mobilephone", "com.apple.SpringBoard"}
# Home screen / lock screen: not app usage, and Screen Time doesn't count them.
IGNORED_PREFIXES = ("com.apple.SpringBoard", "com.apple.springboard", "com.apple.InCallService")

REPO_URL = os.environ.get("SCREENTIME_REPO", "https://github.com/Chetopsa/chetopsa.github.io.git")
DATA_PATH = "screentime/data.json"
# A dedicated clone, so the script never touches the working tree you edit in.
STATE_DIR = Path(os.environ.get("SCREENTIME_STATE", Path.home() / "Library/Application Support/screentime-sync"))
CLONE_DIR = STATE_DIR / "repo"

FRIENDLY = {
    "com.apple.mobilesafari": "Safari",
    "com.apple.MobileSMS": "Messages",
    "com.apple.mobilemail": "Mail",
    "com.apple.mobilephone": "Phone",
    "com.apple.facetime": "FaceTime",
    "com.apple.camera": "Camera",
    "com.apple.mobileslideshow": "Photos",
    "com.apple.Music": "Music",
    "com.apple.Maps": "Maps",
    "com.apple.mobilenotes": "Notes",
    "com.apple.Health": "Health",
    "com.apple.Preferences": "Settings",
    "com.apple.podcasts": "Podcasts",
    "com.apple.mobilecal": "Calendar",
    "com.apple.weather": "Weather",
    "com.apple.mobiletimer": "Clock",
    "com.burbn.instagram": "Instagram",
    "com.zhiliaoapp.musically": "TikTok",
    "com.atebits.Tweetie2": "X",
    "com.google.ios.youtube": "YouTube",
    "com.toyopagroup.picaboo": "Snapchat",
    "net.whatsapp.WhatsApp": "WhatsApp",
    "com.reddit.Reddit": "Reddit",
    "com.spotify.client": "Spotify",
    "com.strava.stravaride": "Strava",
    "com.facebook.Facebook": "Facebook",
    "com.facebook.Messenger": "Messenger",
    "com.hammerandchisel.discord": "Discord",
    "com.tinyspeck.chatlyio": "Slack",
    "com.google.chrome.ios": "Chrome",
    "com.google.Gmail": "Gmail",
    "com.google.Maps": "Google Maps",
    "com.netflix.Netflix": "Netflix",
    "com.anthropic.claude": "Claude",
    "com.openai.chat": "ChatGPT",
    "io.colonist.colonist": "Colonist",
    "com.softacular.Sportacular": "Yahoo Sports",
    "com.blitzstudios.sleeperbot": "Sleeper",
    "com.overdrive.dewey": "Libby",
    "com.garmin.connect.mobile": "Garmin Connect",
    "com.apple.findmy": "Find My",
    "com.apple.PassbookUIService": "Wallet",
    "com.apple.MobileAddressBook": "Contacts",
    "com.apple.VisualIntelligenceCamera": "Visual Intelligence",
    "com.fidelity.watchlist": "Fidelity",
    "com.united.UnitedCustomerFacingIPhone": "United",
    "com.waymo.client": "Waymo",
    "com.fliff.app": "Fliff",
    "com.limebike": "Lime",
}


def log(msg):
    print(f"[screentime] {msg}", flush=True)


# ---------- SEGB v2 + protobuf ----------

def read_varint(buf, i):
    shift = val = 0
    while True:
        b = buf[i]
        i += 1
        val |= (b & 0x7F) << shift
        if not b & 0x80:
            return val, i
        shift += 7


def decode_proto(buf):
    """Top-level fields only: {field_number: value}. Last value wins."""
    out, i = {}, 0
    while i < len(buf):
        key, i = read_varint(buf, i)
        field, wire = key >> 3, key & 7
        if wire == 0:
            out[field], i = read_varint(buf, i)
        elif wire == 1:
            out[field] = struct.unpack_from("<d", buf, i)[0]
            i += 8
        elif wire == 2:
            n, i = read_varint(buf, i)
            out[field] = bytes(buf[i : i + n])
            i += n
        elif wire == 5:
            out[field] = struct.unpack_from("<f", buf, i)[0]
            i += 4
        else:
            raise ValueError(f"wire type {wire}")
    return out


BUNDLE_RE = re.compile(r"^[A-Za-z0-9-]+(\.[A-Za-z0-9_-]+)+$")


def plausible_ts(v):
    # 2020-01-01 .. tomorrow, in Apple-epoch seconds
    return isinstance(v, float) and 6e8 < v < time.time() - APPLE_EPOCH + 86400


def parse_event(payload):
    """(ts, bundle, kind, starting) or None if the record isn't a sane event."""
    try:
        p = decode_proto(payload)
    except (ValueError, IndexError, struct.error):
        return None
    ts, bundle = p.get(4), p.get(6)
    if not plausible_ts(ts) or not isinstance(bundle, bytes):
        return None
    try:
        bundle = bundle.decode("ascii")
    except UnicodeDecodeError:
        return None
    if not BUNDLE_RE.match(bundle):
        return None
    # field 2: 1 = an app, 3 = system UI (app library, control center...)
    # field 3: 1 = came to the front, 0 = left it
    return ts, bundle, p.get(2), p.get(3) == 1


def segb_records(data):
    """Yield the protobuf payload of every live record in a SEGB v2 file."""
    if data[:4] != b"SEGB" or len(data) < 48:
        return
    count = struct.unpack_from("<I", data, 4)[0]
    index = []
    for k in range(count):
        pos = len(data) - 16 * (k + 1)
        if pos < 32:
            break
        end, state, _ts = struct.unpack_from("<IId", data, pos)
        index.append((end, state))
    if not index:
        return

    # Undocumented details: are end offsets absolute or relative to the
    # 32-byte header, and how are records padded? Try each layout and keep
    # the one under which the most records decode to a sane event.
    def layout(base, align):
        out, prev = [], 32
        for end, state in index:
            stop = base + end
            if state == 1 and prev + 8 < stop <= len(data):
                out.append(data[prev + 8 : stop])
            prev = stop + (-stop) % align
        return out

    best, best_score = [], -1
    for base in (32, 0):
        for align in (4, 8, 1):
            recs = layout(base, align)
            sample = recs[:: max(1, len(recs) // 200)]
            score = sum(1 for r in sample if parse_event(r))
            if score > best_score:
                best, best_score = recs, score
    yield from best


def read_events(folder):
    events = set()
    for f in sorted(folder.iterdir()):
        if not f.is_file():
            continue
        try:
            data = f.read_bytes()
        except PermissionError:
            raise
        except OSError:
            continue
        for payload in segb_records(data):
            ev = parse_event(payload)
            if ev:
                events.add(ev)
    return sorted(events)


def pick_device():
    try:
        folders = [d for d in BIOME_REMOTE.iterdir() if d.is_dir()]
    except PermissionError:
        sys.exit(
            f"Permission denied reading {BIOME_REMOTE}.\n"
            f"Grant Full Disk Access to the app running this ({os.path.realpath(sys.executable)})."
        )
    except FileNotFoundError:
        sys.exit(f"{BIOME_REMOTE} not found. Is Screen Time 'Share across devices' on?")
    if DEVICE_ID:
        return BIOME_REMOTE / DEVICE_ID
    best = None
    for d in folders:
        files = [f for f in d.iterdir() if f.is_file()]
        if not files:
            continue
        newest = max(files, key=lambda f: f.stat().st_mtime)
        bundles = {ev[1] for ev in map(parse_event, segb_records(newest.read_bytes())) if ev}
        if bundles & IOS_MARKERS and (best is None or newest.stat().st_mtime > best[0]):
            best = (newest.stat().st_mtime, d)
    if not best:
        sys.exit(f"No iPhone data found under {BIOME_REMOTE}. Set SCREENTIME_DEVICE_ID.")
    return best[1]


# ---------- aggregation ----------

GENERIC_PARTS = {"ios", "iphone", "app", "mobile", "client", "release", "watchlist"}


def app_name(bundle):
    if bundle in FRIENDLY:
        return FRIENDLY[bundle]
    # co.hinge.mobile.ios -> Hinge, com.ubercab.UberClient -> Uber
    parts = [p for p in bundle.split(".")[1:] if p.lower() not in GENERIC_PARTS] or [bundle]
    name = re.sub(r"(App|Client|UIService)$", "", parts[-1]) or parts[-1]
    return name[:1].upper() + name[1:]


def intervals(events):
    """(start_unix, seconds, bundle) for each time an app was in front:
    a "came to front" event paired with that app's next "left" event."""
    out, open_since = [], {}
    for ts, bundle, kind, starting in events:
        if kind != 1 or bundle.startswith(IGNORED_PREFIXES):
            continue
        if starting:
            # Only one app is in front at a time; close anything left open
            # (a missed "left" event) when the next app starts.
            for b, t in list(open_since.items()):
                if b != bundle:
                    out.append((t, ts, b))
                    del open_since[b]
            open_since.setdefault(bundle, ts)
        elif bundle in open_since:
            out.append((open_since.pop(bundle), ts, bundle))
        # an app still open at the end of the log isn't counted until it closes
    return [
        (start + APPLE_EPOCH, min(stop - start, MAX_INTERVAL), b)
        for start, stop, b in out
        if stop > start
    ]


def aggregate(spans, cutoff):
    days = defaultdict(lambda: {"total": 0.0, "hours": [0.0] * 24, "apps": defaultdict(float)})
    for start, dur, bundle in spans:
        # Split across hour boundaries so the hourly chart is right.
        t, left = start, dur
        while left > 0:
            dt = datetime.fromtimestamp(t).astimezone()
            next_hour = (dt.replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)).timestamp()
            chunk = min(left, next_hour - t)
            if dt >= cutoff:
                d = days[dt.date().isoformat()]
                d["total"] += chunk
                d["hours"][dt.hour] += chunk
                d["apps"][app_name(bundle)] += chunk
            t += chunk
            left -= chunk

    out = {}
    for key, d in days.items():
        apps = sorted(d["apps"].items(), key=lambda kv: -kv[1])
        top, rest = apps[:TOP_APPS_PER_DAY], apps[TOP_APPS_PER_DAY:]
        if rest:
            top.append(("Other", sum(v for _, v in rest)))
        out[key] = {
            "total": round(d["total"]),
            "pickups": 0,  # not in this stream
            "hours": [round(h) for h in d["hours"]],
            "apps": [{"name": n, "secs": round(s)} for n, s in top if s >= 30],
        }
    return out


def merge(existing, fresh, cutoff_day):
    """Fresh data wins for any day Biome still has. Days it has already
    dropped are kept from the old file, then anything outside the window goes."""
    days = {**existing.get("days", {}), **fresh}
    return {k: days[k] for k in sorted(days) if k >= cutoff_day}


# ---------- publishing ----------

def git(*args, cwd=CLONE_DIR):
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, check=True).stdout


def prepare_clone():
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    if not (CLONE_DIR / ".git").exists():
        log("cloning repo (first run)")
        subprocess.run(
            ["git", "clone", "--depth", "1", "--branch", "main", REPO_URL, str(CLONE_DIR)],
            check=True,
        )
    git("fetch", "--depth", "1", "origin", "main")
    git("reset", "--hard", "origin/main")


def publish(build):
    for attempt in range(3):
        prepare_clone()
        path = CLONE_DIR / DATA_PATH
        old = json.loads(path.read_text()) if path.exists() else {}
        doc = build(old)
        if old.get("days") == doc["days"]:
            log("no change; nothing to push")
            return
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(doc, separators=(",", ":")) + "\n")
        git("add", DATA_PATH)
        git("commit", "-m", "Update screen time data")
        try:
            git("push", "origin", "HEAD:main")
            log(f"pushed {len(doc['days'])} days")
            return
        except subprocess.CalledProcessError as e:
            # Usually the hourly Strava bot pushed first. Re-fetch and retry.
            log(f"push rejected (attempt {attempt + 1}): {e.stderr.strip()}")
    sys.exit("giving up after 3 push attempts")


def fmt_ts(apple_ts):
    return datetime.fromtimestamp(apple_ts + APPLE_EPOCH).strftime("%Y-%m-%d %H:%M:%S")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--inspect", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    now = datetime.now().astimezone()
    cutoff = (now - timedelta(days=WINDOW_DAYS - 1)).replace(hour=0, minute=0, second=0, microsecond=0)
    cutoff_day = cutoff.date().isoformat()

    device = pick_device()
    events = read_events(device)
    if not events:
        sys.exit(f"No events decoded from {device}")
    log(f"device {device.name}: {len(events)} events, latest {fmt_ts(events[-1][0])}")

    if args.inspect:
        # Raw fields of the newest records, to work out what each field means.
        newest = max((f for f in device.iterdir() if f.is_file()), key=lambda f: f.stat().st_mtime)
        rows = []
        for payload in segb_records(newest.read_bytes()):
            try:
                p = decode_proto(payload)
            except (ValueError, IndexError, struct.error):
                continue
            rows.append(p)
        rows.sort(key=lambda p: p.get(4, 0) if isinstance(p.get(4), float) else 0)
        for p in rows[-60:]:
            parts = []
            for k in sorted(p):
                v = p[k]
                if k == 1 and isinstance(v, bytes):
                    v = v.decode("utf-8", "replace").rsplit(".", 1)[-1]  # transition reason
                elif isinstance(v, bytes):
                    v = v.decode("utf-8", "replace")[:40]
                elif plausible_ts(v):
                    v = fmt_ts(v)[5:]
                parts.append(f"{k}={v}")
            print("  " + "  ".join(parts))
        return

    fresh = aggregate(intervals(events), cutoff)
    through = datetime.fromtimestamp(events[-1][0] + APPLE_EPOCH).astimezone()

    def build(old):
        return {
            "updated": now.isoformat(timespec="seconds"),
            "through": through.isoformat(timespec="seconds"),
            "windowDays": WINDOW_DAYS,
            "days": merge(old, fresh, cutoff_day),
        }

    if args.dry_run:
        doc = build({})
        for day, d in doc["days"].items():
            top = ", ".join(f"{a['name']} {a['secs'] // 60}m" for a in d["apps"][:3])
            print(f"{day}  {d['total'] / 3600:5.1f}h  {top}")
        return

    publish(build)


if __name__ == "__main__":
    main()
