import { useState, useEffect, ReactNode } from "react";
import {
  Download,
  Maximize2,
  Printer,
  FileDown,
  Minimize2,
  ChartNoAxesCombined,
} from "lucide-react";
import {
  calculate,
  fmt,
  fa,
  value,
  pct,
  Course,
  sum,
  today,
  duration,
  ratio,
  seq,
} from "./engine";
import { Modal, Ring, Empty } from "./ui";
import { toCanvas, toSvg } from "html-to-image";
import { zipSync } from "fflate";
export function download(file: string, data: Blob | string) {
  const a = document.createElement("a");
  a.download = file;
  a.href = typeof data === "string" ? data : URL.createObjectURL(data);
  a.click();
  if (typeof data !== "string")
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function csv(c: Course) {
  const m = calculate(c),
    lines = [
      ["تاریخ", ...c.acts.map((a) => a.name), "درصد", "ثانیه"],
      ...m.rows.map((r) => [
        fmt(r.d),
        ...r.cells.map((x, k) => x.v / 10 ** c.acts[k].digits),
        r.p,
        r.time,
      ]),
    ];
  download(
    "Roshanaye-Del.csv",
    new Blob(
      [
        "\ufeff" +
          lines
            .map((r) =>
              r
                .map(
                  (x) =>
                    '"' +
                    String(x)
                      .replace(/^[=+@-]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
}
type Props = { c: Course; select: (d: number, k?: number) => void };
export function Matrix({
  c,
  select,
  report = false,
}: { report?: boolean } & Props) {
  const [filter, F] = useState("all"),
    [sort, S] = useState(false),
    m = calculate(c),
    rows = m.rows.filter(
      (r) => filter === "all" || (r.p === 100) === (filter === "done"),
    );
  if (sort) rows.sort((a, b) => b.p - a.p);
  return (
    <>
      <div className="between">
        <h3>جدول عملکرد روزانه</h3>
        {!report && (
          <div className="line tools">
            <select onChange={(e) => F(e.target.value)}>
              <option value="all">همه روزها</option>
              <option value="done">کامل</option>
              <option value="part">ناقص</option>
            </select>
            <button onClick={() => S(!sort)}>
              {sort ? "ترتیب تاریخ" : "بیشترین پیشرفت"}
            </button>
            <button onClick={() => csv(c)}>CSV</button>
            <button onClick={() => print()}>
              <Printer />
            </button>
          </div>
        )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>روز</th>
              {c.acts.map((a) => (
                <th key={a.id}>{a.name}</th>
              ))}
              <th>پیشرفت</th>
              <th>زمان</th>
              <th>وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.d}>
                <td>
                  <button onClick={() => select(r.d)}>
                    {fa(r.i + 1)} · {fmt(r.d, false)}
                  </button>
                </td>
                {r.cells.map((x, k) => (
                  <td key={k}>
                    <button
                      title={
                        value(c.acts[k], x.v) +
                        " از " +
                        value(c.acts[k], x.goal)
                      }
                      className={x.p === 100 ? "soft" : ""}
                      onClick={() => select(r.d, k)}
                    >
                      {x.p === 100 ? "✓ " : ""}
                      {value(c.acts[k], x.v)}
                    </button>
                  </td>
                ))}
                <td>{pct(r.p)}</td>
                <td>{duration(r.time)}</td>
                <td>
                  {r.p === 100
                    ? "کامل"
                    : r.active
                      ? "در جریان"
                      : r.d > today()
                        ? "آینده"
                        : "ناقص"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>مجموع</th>
              {m.totals.map((v, k) => (
                <th key={k}>{value(c.acts[k], v)}</th>
              ))}
              <th>{pct(m.overall)}</th>
              <th>{duration(m.totalTime)}</th>
              <th>{fa(m.complete)} کامل</th>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
const names = [
  "روند عملکرد روزانه",
  "مقایسه با روز قبل",
  "پیشرفت تجمعی و مورد انتظار",
  "تحقق اهداف",
  "مقایسه فعالیت‌ها",
  "نقشه حرارتی",
  "زمان عبادت",
  "تعادل فعالیت‌ها",
  "انجام‌شده و باقی‌مانده",
];
export function Analysis({
  c,
  select,
  name = "",
  report = false,
  mini = false,
}: { name?: string; report?: boolean; mini?: boolean } & Props) {
  const m = calculate(c),
    A = c.acts,
    [lo, L] = useState(0),
    [hi, H] = useState(c.count - 1),
    [act, K] = useState(-1),
    [hours, U] = useState(false),
    [hidden, B] = useState<number[]>([]),
    [full, F] = useState(-1),
    [out, O] = useState(-1),
    [type, T] = useState("png"),
    [scale, Z] = useState(2),
    [msg, M] = useState(""),
    [notes, N] = useState(false),
    [omit, Q] = useState<number[]>([]),
    [hover, V] = useState("");
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") F(-1);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const rows = m.rows.slice(lo, hi + 1),
    n = rows.length,
    valid = rows.filter((r) => r.d <= today() || r.active),
    now = today(),
    avg = (v: number[]) => sum(v) / (v.length || 1),
    p = (i: number) => (act < 0 ? m.rows[i].p : m.rows[i].cells[act].p),
    diff = (i: number) => (i && m.rows[i].d <= now ? p(i) - p(i - 1) : 0),
    times = rows.map((r) => r.time / (hours ? 3600 : 60)),
    peak = Math.max(1, ...times),
    mean = avg(valid.map((r) => p(r.i))),
    rank = [...valid].sort((a, b) => p(b.i) - p(a.i)),
    has = rows.some((r) => r.active),
    changes = valid.filter((r) => r.i && r.d <= now).map((r) => diff(r.i)),
    options = m.rows.map((r) => (
      <option key={r.i} value={r.i}>
        {fmt(r.d)}
      </option>
    )),
    ids = mini ? [0, 8] : seq(9),
    colors = A.map((a) => a.color);
  const [size, Y] = useState("auto"),
    [width, WX] = useState(1080),
    [height, HY] = useState(1080),
    [bg, BG] = useState("current"),
    [preview, PV] = useState("");
  const [w, h] =
    size === "custom" ? [width, height] : size.split("x").map(Number);
  async function renderImage(id: number, thumb = false) {
    const el = document.getElementById("plot" + id)!;
    const color =
      bg === "current"
        ? getComputedStyle(el).backgroundColor
        : bg === "transparent" && type !== "jpeg"
          ? "transparent"
          : bg === "dark"
            ? "#152b25"
            : "#fffefa";
    const style: Record<string, string> = {
      background: color,
      position: "relative",
      overflow: "visible",
      height: "auto",
      maxHeight: "none",
    };
    if (bg === "dark" || bg === "light")
      Object.assign(
        style,
        bg === "dark"
          ? {
              "--text": "#f0f5ef",
              "--card": "#152b25",
              "--muted": "#a0b5ab",
              "--green": "#80d6b5",
              "--border": "#254138",
              color: "#f0f5ef",
            }
          : {
              "--text": "#1c332c",
              "--card": "#fffefa",
              "--muted": "#6b7b73",
              "--green": "#24745d",
              "--border": "#e4e9e1",
              color: "#1c332c",
            },
      );
    const ew = el.offsetWidth,
      eh = el.offsetHeight,
      tw = size === "auto" ? ew * scale : w,
      th = size === "auto" ? eh * scale : h;
    const shrink = thumb ? Math.min(1, 500 / Math.max(tw, th)) : 1;
    const options = {
      style,
      pixelRatio: Math.min(tw / ew, th / eh) * shrink,
      filter: (x: HTMLElement) =>
        !(x instanceof Element && x.classList.contains("tools")),
    };
    if (type === "svg" && !thumb) return toSvg(el, options);
    const raw = await toCanvas(el, options),
      canvas = document.createElement("canvas");
    canvas.width = Math.round(tw * shrink);
    canvas.height = Math.round(th * shrink);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      raw,
      Math.round((canvas.width - raw.width) / 2),
      Math.round((canvas.height - raw.height) / 2),
    );
    return canvas.toDataURL(type === "jpeg" ? "image/jpeg" : "image/png", 0.98);
  }
  const goodSize =
    size === "auto" || (w >= 240 && h >= 240 && w <= 5000 && h <= 5000);
  useEffect(() => {
    let alive = true;
    PV("");
    M("");
    if (out >= 0 && goodSize) {
      const tid = setTimeout(
        () =>
          renderImage(out === 10 ? ids[0] : out, true)
            .then((url) => {
              if (alive) PV(url);
            })
            .catch(() => {
              if (alive) M("پیش‌نمایش در دسترس نیست");
            }),
        200,
      );
      return () => {
        alive = false;
        clearTimeout(tid);
      };
    }
  }, [out, size, width, height, type, bg, scale]);
  async function output() {
    M("در حال آماده‌سازی…");
    try {
      const files: Record<string, Uint8Array> = {};
      for (const id of out === 10 ? ids : [out]) {
        const url = await renderImage(id);
        if (out !== 10) download("Roshanaye-Del-" + id + "." + type, url);
        else
          files[id + "." + type] = new Uint8Array(
            await (await fetch(url)).arrayBuffer(),
          );
      }
      if (out === 10)
        download("charts.zip", new Blob([new Uint8Array(zipSync(files))]));
      M("");
      O(-1);
    } catch {
      M("ذخیره تصویر ممکن نشد. کیفیت پایین‌تر را امتحان کنید.");
    }
  }
  function plot(id: number) {
    const point = (k: number, v: number) =>
      `${180 + Math.sin((k * 2 * Math.PI) / A.length) * v * 0.85},${108 - Math.cos((k * 2 * Math.PI) / A.length) * v * 0.85}`;
    if (id === 3 || id === 8)
      return (
        <div className={id === 3 ? "donuts" : "stack"}>
          {A.map((a, k) => {
            const v = m.totals[k],
              r = ratio(v, a.target);
            return (
              <div style={{ color: a.color }} key={k}>
                {id === 3 && <Ring p={r}>{pct(r)}</Ring>}
                <div className="between">
                  <b>{a.name}</b>
                  {id === 8 && pct(r)}
                </div>
                {id === 8 && <progress value={r} max="100" />}
                <small>
                  {value(a, v)} از {value(a, a.target)} {a.unit} · مانده{" "}
                  {value(a, Math.max(0, a.target - v))}
                  {v > a.target ? " · اضافه " + value(a, v - a.target) : ""}
                </small>
              </div>
            );
          })}
        </div>
      );
    if (id === 5)
      return (
        <div className="scroll">
          {A.map((a, k) => (
            <div key={k} className="heat">
              <small>{a.name}</small>
              {rows.map((r) => (
                <button
                  key={r.i}
                  title={fmt(r.d) + " · " + pct(r.cells[k].p)}
                  style={{
                    background: `color-mix(in srgb,var(--green) ${r.cells[k].p}%,var(--soft))`,
                    color: r.cells[k].p > 60 ? "white" : "var(--text)",
                  }}
                  onClick={() => select(r.d, k)}
                >
                  {r.cells[k].p === 100 ? "✓" : fa(r.i + 1)}
                </button>
              ))}
            </div>
          ))}
        </div>
      );
    if (id === 7)
      return (
        <svg viewBox="0 0 360 225">
          {[25, 50, 75, 100].map((v) => (
            <polygon
              key={v}
              points={A.map((_, k) => point(k, v)).join(" ")}
              fill="none"
              stroke="#c7a76b"
            />
          ))}
          <polygon
            points={A.map((a, k) =>
              point(k, ratio(m.totals[k], a.target)),
            ).join(" ")}
            fill="#34ac7955"
            stroke="var(--green)"
          />
          {A.map((a, k) => {
            const [x, y] = point(k, 116).split(",");
            return (
              <text key={k} x={x} y={+y + 4} textAnchor="middle">
                {a.name}
                <title>{pct(ratio(m.totals[k], a.target))}</title>
              </text>
            );
          })}
        </svg>
      );
    const w = Math.max(420, n * 35),
      step = (w - 38) / n,
      x = (j: number) => w - 10 - step * (j + 0.5),
      base = id === 1 ? 94 : 170,
      y = (v: number) => base - (v * (base - 14)) / 100,
      vals = rows.map((r, j) =>
        id === 6
          ? (times[j] / peak) * 100
          : id === 1
            ? diff(r.i)
            : id === 2
              ? act < 0
                ? r.acc
                : r.cells[act].all
              : p(r.i),
      ),
      line = vals.map((v, j) => `${x(j)},${y(v)}`).join(" ");
    return (
      <>
        <div className="scroll">
          <svg style={{ minWidth: w > 420 ? w : 270 }} viewBox={`0 0 ${w} 200`}>
            <defs>
              <linearGradient id={"fill" + id} x2="0" y2="1">
                <stop stopColor="#38ae88" stopOpacity=".4" />
                <stop offset="1" stopColor="#38ae88" stopOpacity=".02" />
              </linearGradient>
            </defs>
            {(id === 1 ? [-100, 0, 100] : [0, 25, 50, 75, 100]).map((v) => (
              <g key={v}>
                <path
                  stroke="var(--border)"
                  strokeDasharray={v ? "4 4" : ""}
                  d={`M32 ${y(v)}H${w}`}
                />
                <text x="15" textAnchor="middle" y={y(v) + 4}>
                  {fa(Math.round(id === 6 ? (v * peak) / 100 : v))}
                </text>
              </g>
            ))}
            {id === 0 && (
              <>
                <polygon
                  points={`${x(0)},170 ${line} ${x(n - 1)},170`}
                  fill={`url(#fill${id})`}
                />
                <path
                  d={`M32 ${y(mean)}H${w}`}
                  strokeDasharray="4 4"
                  stroke="#c5a04e"
                />
              </>
            )}
            {id === 2 && (
              <polyline
                points={rows
                  .map((r, j) => `${x(j)},${y(((r.i + 1) * 100) / c.count)}`)
                  .join(" ")}
                fill="none"
                stroke="#c7a76b"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
            )}
            {(id === 0 || id === 2) && (
              <polyline
                points={line}
                stroke="var(--green)"
                strokeWidth="3"
                fill="none"
              />
            )}
            {rows.map((r, j) => {
              const v = vals[j],
                tip =
                  fmt(r.d, false) +
                  " · " +
                  (id === 6
                    ? duration(r.time)
                    : id === 1
                      ? !r.i || r.d > now
                        ? "بدون مقایسه"
                        : fa(+v.toFixed(2)) + " واحد درصد"
                      : id === 4
                        ? r.cells.map((x) => pct(x.p)).join(" / ")
                        : pct(v));
              return (
                <g
                  key={j}
                  onMouseEnter={() => V(id + ":" + tip)}
                  onMouseLeave={() => V("")}
                  onClick={() => select(r.d)}
                  style={{ cursor: "pointer" }}
                >
                  <title>{tip}</title>
                  {id === 4 ? (
                    r.cells.map((cell, k) =>
                      hidden.includes(k) ? null : (
                        <rect
                          key={k}
                          x={x(j) - step * 0.4 + (k * step * 0.8) / A.length}
                          width={(step * 0.74) / A.length}
                          y={y(cell.p)}
                          height={170 - y(cell.p)}
                          fill={colors[k]}
                          rx="2"
                        />
                      ),
                    )
                  ) : id === 1 || id === 6 ? (
                    <rect
                      x={x(j) - 10}
                      y={Math.min(base, y(v))}
                      height={Math.abs(base - y(v))}
                      width="20"
                      fill={v < 0 ? "#d2a153" : "var(--green)"}
                      rx="4"
                    />
                  ) : (
                    <circle cx={x(j)} cy={y(v)} r="4" fill="var(--green)" />
                  )}
                  <text x={x(j)} y="193" textAnchor="middle">
                    {fa(r.i + 1)}
                  </text>
                  <rect
                    x={x(j) - step / 2}
                    width={step}
                    height="190"
                    fill="transparent"
                  />
                </g>
              );
            })}
          </svg>
        </div>
        <small>
          {hover.startsWith(id + ":")
            ? hover.slice(2)
            : !has
              ? "هنوز فعالیتی ثبت نشده است."
              : id === 0
                ? "میانگین: " + pct(mean)
                : id === 2
                  ? "سبز: واقعی · طلایی: مورد انتظار"
                  : id === 1
                    ? changes.length
                      ? "میانگین تغییر: " +
                        fa(+avg(changes).toFixed(2)) +
                        " واحد درصد"
                      : "داده کافی برای مقایسه وجود ندارد."
                    : id === 6
                      ? "بیشترین زمان: " +
                        duration(Math.max(...rows.map((r) => r.time)))
                      : "درصد تحقق روزانه"}
        </small>
        {id === 4 && (
          <div className="line">
            {A.map((a, k) => (
              <button
                key={k}
                style={{
                  color: a.color,
                  opacity: hidden.includes(k) ? 0.45 : 1,
                }}
                onClick={() =>
                  B(
                    hidden.includes(k)
                      ? hidden.filter((v) => v !== k)
                      : [...hidden, k],
                  )
                }
              >
                {a.name}
              </button>
            ))}
          </div>
        )}
        {id === 6 && (
          <>
            <button className="tools" onClick={() => U(!hours)}>
              {hours ? "ساعت" : "دقیقه"}
            </button>
            {A.map((a) => (
              <small key={a.id}>
                {a.name}:{" "}
                {duration(
                  sum(
                    c.logs
                      .filter(
                        (e) =>
                          e.a === a.id &&
                          e.day >= rows[0].d &&
                          e.day <= rows[n - 1].d,
                      )
                      .map((e) => e.seconds || 0),
                  ),
                )}{" "}
              </small>
            ))}
          </>
        )}
      </>
    );
  }
  return (
    <>
      {!mini && (
        <div className="panel line tools">
          {report ? (
            <>
              <button className="primary" onClick={() => window.print()}>
                <Printer />
                پیش‌نمایش و ذخیره PDF
              </button>
              <button onClick={() => O(9)}>تصویر خلاصه</button>
              <label>
                <input
                  type="checkbox"
                  checked={notes}
                  onChange={() => N(!notes)}
                />
                یادداشت‌ها در گزارش
              </label>
              <details>
                <summary>انتخاب نمودارها</summary>
                {names.map((v, i) => (
                  <label key={v}>
                    <input
                      type="checkbox"
                      checked={!omit.includes(i)}
                      onChange={() =>
                        Q(
                          omit.includes(i)
                            ? omit.filter((x) => x !== i)
                            : [...omit, i],
                        )
                      }
                    />
                    {v}
                  </label>
                ))}
              </details>
            </>
          ) : (
            <>
              از
              <select
                value={lo}
                onChange={(e) => L(Math.min(hi, +e.target.value))}
              >
                {options}
              </select>
              تا
              <select
                value={hi}
                onChange={(e) => H(Math.max(lo, +e.target.value))}
              >
                {options}
              </select>
              <select value={act} onChange={(e) => K(+e.target.value)}>
                <option value={-1}>روند کل</option>
                {A.map((a, k) => (
                  <option value={k} key={k}>
                    {a.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  L(0);
                  H(c.count - 1);
                  K(-1);
                  B([]);
                }}
              >
                بازنشانی
              </button>
            </>
          )}
          <button onClick={() => O(10)}>
            <Download />
            نمودارها ZIP
          </button>
          <button onClick={() => csv(c)}>CSV</button>
        </div>
      )}
      {report && (
        <>
          <section className="panel cover center" id="plot9">
            <img src="/mark.svg" width="70" alt="روشنای دل" />
            <h1>
              {c.title} {name && " · " + name}
            </h1>
            <p>
              {fmt(c.start)} تا {fmt(m.end)} · {fa(c.count)} روز
            </p>
            <Ring p={m.overall}>{pct(m.overall)}</Ring>
            <h3>
              {m.overall === 100
                ? "تکمیل شد"
                : now > m.end
                  ? "پایان دوره"
                  : now < c.start
                    ? "در انتظار شروع"
                    : "در حال انجام"}
            </h3>
            <p>
              {fa(m.complete)} روز کامل · {fa(c.count - m.complete)} روز ناقص ·{" "}
              {duration(m.totalTime)} زمان عبادت
            </p>
            {plot(8)}
            <p>روشنای دل · تاریخ گزارش: {fmt(now)}</p>
          </section>
          <section className="panel paper">
            <Matrix c={c} select={select} report />
          </section>
        </>
      )}
      {!mini && (
        <section className="panel">
          <h2>
            <ChartNoAxesCombined />
            نگاهی به مسیر شما
          </h2>
          {has && valid.length ? (
            <>
              <p>
                بهترین روز: {fmt(rank[0].d)} · کمترین پیشرفت:{" "}
                {fmt(rank[rank.length - 1].d)} · میانگین: {pct(mean)} · رکورد
                استمرار: {fa(m.best)} روز
              </p>
              <p>
                میانگین زمان: {duration(avg(valid.map((r) => r.time)))} · جلسات:{" "}
                {fa(
                  c.logs.filter(
                    (e) =>
                      e.seconds && e.day >= rows[0].d && e.day <= rows[n - 1].d,
                  ).length,
                )}{" "}
                {changes.length
                  ? " · بالاترین تغییر: " +
                    fa(+Math.max(...changes).toFixed(2)) +
                    " واحد درصد"
                  : ""}
              </p>
              {n > 1 && rows[n - 1].d <= now && (
                <p>
                  تغییر از ابتدا تا انتهای بازه:{" "}
                  {fa(+(p(hi) - p(lo)).toFixed(2))} واحد درصد
                </p>
              )}
              {m.end >= now &&
                A.map((a, k) => (
                  <small key={k}>
                    روزانه{" "}
                    {value(
                      a,
                      Math.ceil(
                        Math.max(0, a.target - m.totals[k]) /
                          (c.count - Math.max(0, now - c.start)),
                      ),
                    )}{" "}
                    {a.unit} {a.name} ·{" "}
                  </small>
                ))}
            </>
          ) : (
            <Empty>برای تحلیل مسیر، فعالیت‌های روزانه را ثبت کنید.</Empty>
          )}
        </section>
      )}
      <div className="cols plots">
        {ids
          .filter((i) => !omit.includes(i))
          .map((i) => (
            <section
              id={"plot" + i}
              key={i}
              className={"panel plot " + (full === i ? "full" : "")}
            >
              <div className="between">
                <h3>{names[i]}</h3>
                <div className="line tools">
                  <button aria-label="دریافت تصویر" onClick={() => O(i)}>
                    <Download />
                  </button>
                  <button
                    aria-label="تغییر اندازه"
                    onClick={() => F(full === i ? -1 : i)}
                  >
                    {full === i ? <Minimize2 /> : <Maximize2 />}
                  </button>
                </div>
              </div>
              {plot(i)}
            </section>
          ))}
      </div>
      {report &&
        notes &&
        rows.map(
          (r) =>
            c.notes[r.d] && (
              <section className="panel" key={r.d}>
                <h3>{fmt(r.d)}</h3>
                {Object.entries(c.notes[r.d]).map(([k, v]) => (
                  <p key={k}>
                    {k}: {v}
                  </p>
                ))}
              </section>
            ),
        )}
      {out >= 0 && (
        <Modal title="خروجی تصویر" close={() => O(-1)}>
          <p>
            {out === 10
              ? "تمام نمودارهای انتخاب‌شده"
              : out === 9
                ? c.title
                : names[out]}
          </p>
          <div className="cols">
            <select
              value={type}
              onChange={(e) => {
                T(e.target.value);
                if (e.target.value === "svg") Y("auto");
              }}
            >
              {["png", "jpeg", "svg"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              disabled={type === "svg" || size !== "auto"}
              value={scale}
              onChange={(e) => Z(+e.target.value)}
            >
              {[1, 2, 3, 4].map((i) => (
                <option value={i} key={i}>
                  کیفیت {fa(i)} برابر
                </option>
              ))}
            </select>
          </div>
          <div className="cols">
            <select
              disabled={type === "svg"}
              value={size}
              onChange={(e) => Y(e.target.value)}
            >
              {[
                "auto",
                "1080x1080",
                "1080x1920",
                "1920x1080",
                "2560x1440",
                "3840x2160",
                "custom",
              ].map((v, i) => (
                <option key={v} value={v}>
                  {
                    [
                      "خودکار",
                      "مربع ۱۰۸۰",
                      "عمودی ۱۰۸۰",
                      "Full HD",
                      "2K",
                      "4K Ultra HD",
                      "ابعاد دلخواه",
                    ][i]
                  }
                </option>
              ))}
            </select>
            <select value={bg} onChange={(e) => BG(e.target.value)}>
              {["current", "light", "dark", "transparent"].map((v, j) => (
                <option key={j} value={v} disabled={j === 3 && type === "jpeg"}>
                  {["زمینه فعلی", "روشن", "تاریک", "شفاف"][j]}
                </option>
              ))}
            </select>
          </div>
          {size === "custom" && (
            <div className="cols">
              <label>
                عرض
                <input
                  type="number"
                  value={width}
                  onChange={(e) => WX(+e.target.value)}
                />
              </label>
              <label>
                ارتفاع
                <input
                  type="number"
                  value={height}
                  onChange={(e) => HY(+e.target.value)}
                />
              </label>
            </div>
          )}
          {preview && (
            <img
              style={{
                maxWidth: "100%",
                maxHeight: 185,
                margin: "auto",
                border: "1px solid var(--border)",
              }}
              src={preview}
              alt="پیش‌نمایش تصویر"
            />
          )}
          {!goodSize && <p>هر بُعد باید بین ۲۴۰ و ۵۰۰۰ باشد.</p>}
          <button
            disabled={!goodSize || msg.startsWith("در حال")}
            className="primary wide"
            onClick={output}
          >
            دانلود
          </button>
          {msg}
        </Modal>
      )}
    </>
  );
}
