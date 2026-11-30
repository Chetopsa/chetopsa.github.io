import { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { colors } from "/src/colors";

// Unlisted page: not in the NavBar, noindex'd below. It is NOT private — the
// repo and this JSON are public. See screentime/README.md.
//
// In production the data is read straight from the repo's main branch, so the
// hourly sync push doesn't need a site rebuild (deploy.yml ignores that path).
// raw.githubusercontent.com serves it with CORS and a ~5 min CDN cache.
const DATA_URL = import.meta.env.DEV
  ? "/screentime/data.json"
  : "https://raw.githubusercontent.com/Chetopsa/chetopsa.github.io/main/screentime/data.json";

const fmt = (secs) => {
  const m = Math.round(secs / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};

const dayLabel = (iso, opts = { weekday: "short", month: "short", day: "numeric" }) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, opts);

const hourLabel = (h) => `${h % 12 || 12}${h < 12 ? "a" : "p"}`;

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    const prevTitle = document.title;
    document.title = "Screen Time";
    return () => {
      meta.remove();
      document.title = prevTitle;
    };
  }, []);
}

const ScreenTime = () => {
  useNoIndex();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [range, setRange] = useState("day"); // day | 7 | 30

  useEffect(() => {
    let live = true;
    fetch(`${DATA_URL}?t=${Math.floor(Date.now() / 60000)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, []);

  const days = useMemo(
    () => (data ? Object.entries(data.days).map(([date, d]) => ({ date, ...d })) : []),
    [data]
  );
  const current = days.find((d) => d.date === selected) ?? days[days.length - 1];

  const apps = useMemo(() => {
    if (!current) return [];
    const pool =
      range === "day"
        ? [current]
        : days.slice(-Number(range));
    const totals = {};
    for (const d of pool) for (const a of d.apps) totals[a.name] = (totals[a.name] ?? 0) + a.secs;
    return Object.entries(totals)
      .map(([name, secs]) => ({ name, secs: secs / pool.length }))
      .sort((a, b) => b.secs - a.secs)
      .slice(0, 12);
  }, [days, current, range]);

  if (error) {
    return (
      <Page>
        <Kicker>Screen Time</Kicker>
        <Lede>Couldn&apos;t load data ({error}). Has the sync run yet?</Lede>
      </Page>
    );
  }
  if (!data) return <Page />;
  if (!days.length) {
    return (
      <Page>
        <Kicker>Screen Time</Kicker>
        <Lede>No days recorded yet.</Lede>
      </Page>
    );
  }

  const last7 = days.slice(-7).map((d) => d.total);
  const prev7 = days.slice(-14, -7).map((d) => d.total);
  const delta = prev7.length ? avg(last7) / avg(prev7) - 1 : null;
  const hasPickups = days.some((d) => d.pickups > 0);

  return (
    <Page>
      <Kicker>Screen Time · iPhone</Kicker>
      <PageTitle>
        Where the <Accent>hours</Accent> went
      </PageTitle>
      <Lede>
        Last {days.length} days. Data through{" "}
        {/* "through" = newest phone event the Mac has received; iCloud can lag days. */}
        {new Date(data.through ?? data.updated).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}
        .
      </Lede>

      <Tiles>
        <Tile>
          <TileLabel>{dayLabel(current.date)}</TileLabel>
          <TileValue>{fmt(current.total)}</TileValue>
          {hasPickups && <TileSub>{current.pickups} pickups</TileSub>}
        </Tile>
        <Tile>
          <TileLabel>7-day average</TileLabel>
          <TileValue>{fmt(avg(last7))}</TileValue>
          {delta !== null && (
            <TileSub>
              {delta >= 0 ? "▲" : "▼"} {Math.abs(Math.round(delta * 100))}% vs prior week
            </TileSub>
          )}
        </Tile>
        <Tile>
          <TileLabel>{days.length}-day average</TileLabel>
          <TileValue>{fmt(avg(days.map((d) => d.total)))}</TileValue>
          <TileSub>{fmt(days.reduce((a, d) => a + d.total, 0))} total</TileSub>
        </Tile>
      </Tiles>

      <Card>
        <CardTitle>Daily total</CardTitle>
        <CardHint>Tap a day to see its breakdown.</CardHint>
        <BarChart
          items={days.map((d) => ({
            key: d.date,
            value: d.total,
            label: dayLabel(d.date, { month: "numeric", day: "numeric" }),
            tip: `${dayLabel(d.date)} · ${fmt(d.total)}`,
          }))}
          selectedKey={current.date}
          onSelect={setSelected}
          labelEvery={Math.ceil(days.length / 8)}
        />
      </Card>

      <Grid>
        <Card>
          <CardTitle>By hour · {dayLabel(current.date)}</CardTitle>
          <BarChart
            items={current.hours.map((v, h) => ({
              key: h,
              value: v,
              label: hourLabel(h),
              tip: `${hourLabel(h)} · ${fmt(v)}`,
            }))}
            labelEvery={6}
            height={140}
          />
        </Card>

        <Card>
          <AppsHeader>
            <CardTitle>Top apps</CardTitle>
            <Segmented role="tablist">
              {[
                ["day", "Day"],
                ["7", "7d avg"],
                ["30", "30d avg"],
              ].map(([k, label]) => (
                <SegButton
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={range === k}
                  $active={range === k}
                  onClick={() => setRange(k)}
                >
                  {label}
                </SegButton>
              ))}
            </Segmented>
          </AppsHeader>
          <AppList>
            {apps.map((a) => (
              <AppRow key={a.name}>
                <AppName title={a.name}>{a.name}</AppName>
                <AppTrack>
                  <AppFill style={{ width: `${(a.secs / apps[0].secs) * 100}%` }} />
                </AppTrack>
                <AppValue>{fmt(a.secs)}</AppValue>
              </AppRow>
            ))}
            {!apps.length && <CardHint>No app data for this day.</CardHint>}
          </AppList>
        </Card>
      </Grid>

      <Details>
        <summary>Table view</summary>
        <Table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Total</th>
              {hasPickups && <th>Pickups</th>}
              <th>Top app</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.date}>
                <td>{dayLabel(d.date)}</td>
                <td>{fmt(d.total)}</td>
                {hasPickups && <td>{d.pickups}</td>}
                <td>{d.apps[0]?.name ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Details>
    </Page>
  );
};

export default ScreenTime;

// Single-series vertical bars in plain SVG. Every bar is its own hit target
// (full column height) with a hover/focus tooltip.
function BarChart({ items, selectedKey, onSelect, labelEvery = 1, height = 180 }) {
  const [hover, setHover] = useState(null);
  // Draw at the container's real pixel width so text and bar height stay a
  // fixed size instead of scaling with the card.
  const [W, setW] = useState(600);
  const wrapRef = useRef(null);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const padB = 22;
  const padT = 8;
  const plotH = height - padB - padT;
  const max = Math.max(...items.map((i) => i.value), 1);
  const step = W / items.length;
  const barW = Math.max(2, Math.min(step - 2, 22)); // 2px surface gap between bars
  const hovered = items.find((i) => i.key === hover);

  return (
    <ChartWrap ref={wrapRef}>
      <svg viewBox={`0 0 ${W} ${height}`} width={W} height={height} role="img" aria-label="Bar chart">
        <line x1="0" x2={W} y1={padT + plotH} y2={padT + plotH} stroke={colors.border} />
        {items.map((it, i) => {
          const h = (it.value / max) * plotH;
          const x = i * step + (step - barW) / 2;
          const dim = selectedKey !== undefined && it.key !== selectedKey;
          const r = Math.min(4, barW / 2, h);
          return (
            <g
              key={it.key}
              tabIndex={onSelect ? 0 : -1}
              style={{ cursor: onSelect ? "pointer" : "default", outline: "none" }}
              onPointerEnter={() => setHover(it.key)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(it.key)}
              onBlur={() => setHover(null)}
              onClick={() => onSelect?.(it.key)}
              onKeyDown={(e) => e.key === "Enter" && onSelect?.(it.key)}
            >
              <rect x={i * step} y={0} width={step} height={padT + plotH} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${padT + plotH} V${padT + plotH - h + r} Q${x},${padT + plotH - h} ${x + r},${padT + plotH - h} H${x + barW - r} Q${x + barW},${padT + plotH - h} ${x + barW},${padT + plotH - h + r} V${padT + plotH} Z`}
                  fill={colors.accent}
                  opacity={hover === it.key ? 1 : dim ? 0.4 : 0.9}
                />
              )}
              {i % labelEvery === 0 && (
                <text
                  x={i * step + step / 2}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fill={colors.faint}
                >
                  {it.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hovered && (
        <Tooltip
          style={{
            left: `${((items.indexOf(hovered) + 0.5) / items.length) * 100}%`,
          }}
        >
          {hovered.tip}
        </Tooltip>
      )}
    </ChartWrap>
  );
}

const Page = styled.main`
  width: 100%;
  max-width: 1040px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 8.5rem 1.25rem 4rem;
  color: ${colors.text};
  text-align: left; /* #root in App.css centers everything by default */

  @media (min-width: 768px) {
    padding: 9rem 2.25rem 4.5rem;
  }
`;

const Kicker = styled.p`
  margin: 0 0 0.9rem;
  color: ${colors.warm};
  font-size: 0.76rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
`;

const PageTitle = styled.h1`
  margin: 0;
  font-size: clamp(2.25rem, 5.3vw, 3.8rem);
  line-height: 1.05;
  letter-spacing: -0.04em;
`;

const Accent = styled.span`
  color: ${colors.accent};
`;

const Lede = styled.p`
  margin: 0.9rem 0 0;
  color: ${colors.muted};
  line-height: 1.85;
`;

const Tiles = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin: 2rem 0 1rem;
`;

const Card = styled.section`
  background: ${colors.surface};
  border: 1px solid ${colors.border};
  border-radius: 14px;
  padding: 1.2rem 1.3rem;
  margin-bottom: 1rem;
  min-width: 0;
`;

const Tile = styled(Card)`
  margin: 0;
`;

const TileLabel = styled.div`
  color: ${colors.mutedDim};
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

const TileValue = styled.div`
  font-size: 2.1rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  margin-top: 0.3rem;
`;

const TileSub = styled.div`
  color: ${colors.faint};
  font-size: 0.85rem;
  margin-top: 0.2rem;
`;

const CardTitle = styled.h2`
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
`;

const CardHint = styled.p`
  margin: 0.25rem 0 0.6rem;
  color: ${colors.faint};
  font-size: 0.82rem;
`;

const Grid = styled.div`
  display: grid;
  gap: 1rem;
  grid-template-columns: 1fr;

  ${Card} {
    margin: 0;
  }

  @media (min-width: 820px) {
    grid-template-columns: 1fr 1fr;
  }
`;

const ChartWrap = styled.div`
  position: relative;
  margin-top: 0.6rem;

  svg {
    display: block;
    overflow: visible;
  }
`;

const Tooltip = styled.div`
  position: absolute;
  top: -0.4rem;
  transform: translate(-50%, -100%);
  background: ${colors.surfaceAlt};
  border: 1px solid ${colors.border};
  color: ${colors.text};
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.3rem 0.55rem;
  border-radius: 6px;
  white-space: nowrap;
  pointer-events: none;
`;

const AppsHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 0.9rem;
`;

const Segmented = styled.div`
  display: flex;
  border: 1px solid ${colors.border};
  border-radius: 999px;
  padding: 2px;
`;

const SegButton = styled.button`
  border: 0;
  border-radius: 999px;
  padding: 0.25rem 0.7rem;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  background: ${({ $active }) => ($active ? colors.accent : "transparent")};
  color: ${({ $active }) => ($active ? colors.onAccent : colors.muted)};
`;

const AppList = styled.div`
  display: grid;
  gap: 0.55rem;
`;

const AppRow = styled.div`
  display: grid;
  /* Narrow: name and minutes on one line, full-width bar underneath, so the
     bar isn't squeezed to a sliver between two fixed columns. */
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: "name value" "track track";
  align-items: center;
  gap: 0.3rem 0.7rem;
  font-size: 0.88rem;

  @media (min-width: 520px) {
    grid-template-columns: minmax(0, 7.5rem) 1fr 4.2rem;
    grid-template-areas: "name track value";
    gap: 0.7rem;
  }
`;

const AppName = styled.span`
  grid-area: name;
  color: ${colors.text};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const AppTrack = styled.div`
  grid-area: track;
  height: 8px;
  border-radius: 4px;
  background: ${colors.surfaceAlt};
  overflow: hidden;
`;

const AppFill = styled.div`
  height: 100%;
  border-radius: 4px;
  background: ${colors.accent};
`;

const AppValue = styled.span`
  grid-area: value;
  color: ${colors.muted};
  text-align: right;
  font-variant-numeric: tabular-nums;
`;

const Details = styled.details`
  margin-top: 1rem;
  color: ${colors.muted};

  summary {
    cursor: pointer;
    font-size: 0.85rem;
  }
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  margin-top: 0.7rem;
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;

  th,
  td {
    text-align: left;
    padding: 0.35rem 0.5rem;
    border-bottom: 1px solid ${colors.borderSoft};
  }

  th {
    color: ${colors.mutedDim};
    font-weight: 600;
  }
`;
