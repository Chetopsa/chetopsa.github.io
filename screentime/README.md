# Screen Time sync

Pushes iPhone Screen Time to `screentime/data.json`; the unlisted page at
`/screentime` (`src/pages/ScreenTime.jsx`) draws it.

```
iPhone ──iCloud (Share across devices)──▶ Mac: ~/Library/Biome/.../App.InFocus/remote/<iphone>
   Mac launchd, hourly + on wake ──▶ sync.py ──git push──▶ screentime/data.json on main
   /screentime page ──fetch──▶ raw.githubusercontent.com/.../main/screentime/data.json
```

- **Why the Mac:** iOS has no export, and Apple's Screen Time API won't let an app send
  usage data anywhere. On macOS 15 the Screen Time database itself is locked even with Full
  Disk Access, but Biome (the system activity log) syncs the iPhone's "app came to front /
  left" events to the Mac. `sync.py` decodes those (SEGB v2 files, protobuf records; layout
  notes in its docstring) and pairs them into minutes per app. Numbers are close to, not
  identical to, Screen Time: no pickups, and system screens (home, app library) aren't counted.
- **Compare against "iPhone", not "All Devices"** in Screen Time: with Share across devices
  on, the phone's Screen Time totals include your Mac.
- **30-day window:** each run rebuilds every day the Mac store still has, merges with
  the existing file, and drops anything older than 30 days. About 12 KB.
- **No rebuild per push:** the page fetches the JSON from the repo at runtime, and
  `deploy.yml` ignores `screentime/data.json` in `paths-ignore`. Updates appear within
  ~5 minutes (raw.githubusercontent.com caching).
- **Separate clone:** the script commits from its own clone in
  `~/Library/Application Support/screentime-sync/repo`, never from your working tree,
  and only pushes when the data changed.

## Setup (once)

1. iPhone and Mac: Settings → Screen Time → turn on **Share across devices** (same Apple ID).
2. `./install.sh` (copies `sync.py` to Application Support and loads the launchd job).
3. Grant **Full Disk Access** to the Python path it prints (System Settings → Privacy &
   Security → Full Disk Access).
4. Check that it can see the iPhone:
   ```bash
   launchctl kickstart -k gui/$(id -u)/com.chetopsa.screentime-sync && tail -f ~/Library/Logs/screentime-sync.log
   ```

After you edit `sync.py`, run `./install.sh` again to copy the new version.

Debug: `python3 sync.py --inspect` (tables + devices) or `--dry-run` (per-day summary,
pushes nothing). For more than one iPhone, set `SCREENTIME_DEVICE` to part of the name.

## How often it runs

The script needs the Mac, and data only gets there after iCloud syncs from the phone.
- **Mac awake:** every hour. If it was asleep, launchd runs once on wake.
- **From your phone (optional):** turn on Remote Login on the Mac, then make an iOS Shortcut
  using *Run Script over SSH*:
  `launchctl kickstart gui/$(id -u)/com.chetopsa.screentime-sync`.
  Starting the launchd job (instead of running python directly over SSH) means it keeps the
  job's Full Disk Access grant. It only reaches the Mac on the same network unless you use
  something like Tailscale.

## Privacy

Unlisted is **not** private. The repo is public, so `data.json` (per-app minutes per
day) is readable by anyone on GitHub, and the page is reachable by URL. It's only kept
out of the nav and search results (`noindex`).
