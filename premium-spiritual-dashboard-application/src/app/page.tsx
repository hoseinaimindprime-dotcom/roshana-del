"use client";
import { useEffect, useState, useRef, ReactNode, CSSProperties } from "react";
import { get, set } from "idb-keyval";
import {
  House,
  CalendarDays,
  CalendarRange,
  BookOpen,
  ChartNoAxesColumn,
  NotebookPen,
  Archive,
  Settings,
  Timer,
  FileChartColumn,
  CloudCheck,
  Moon,
  Sun,
  Bell,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Minus,
  History,
  Ellipsis,
  Download,
  Undo2,
  Clock3,
  Flame,
  Target,
  Trash2,
  Play,
  SquareCheckBig,
  Flower2,
  LayoutGrid,
  BookOpenCheck,
  BookMarked,
  LifeBuoy,
  CircleHelp,
  Leaf,
  Pencil,
  CalendarCheck,
  RotateCcw,
  Star,
  Sparkles,
  Menu,
  NotebookTabs,
  ListChecks,
} from "lucide-react";
import {
  Act,
  Course,
  State,
  Entry,
  seq,
  uid,
  init,
  course,
  calculate,
  today,
  fmt,
  weekday,
  fa,
  pct,
  value,
  ratio,
  clock,
  duration,
  num,
  sum,
  week,
} from "./engine";
import { Modal, Ring, Month, Amount, Planner, Empty, EditAct } from "./ui";
import { Matrix, Analysis, download, csv } from "./analysis";
import { Focus, Reminders, beep } from "./focus";
const labels = [
  "خانه",
  "برنامه روزانه",
  "تقویم عبادات",
  "ذکرشمار",
  "تمرکز و زمان‌سنج",
  "نمودارها و تحلیل",
  "کارنامه دوره",
  "یادداشت‌های من",
  "آرشیو دوره‌ها",
  "تنظیمات",
];
function Beads() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      {seq(11).map((i) => (
        <circle
          key={i}
          cx={10 + 7.6 * Math.cos(i * 0.571)}
          cy={10 + 7.6 * Math.sin(i * 0.571)}
          r="1.66"
        />
      ))}
      <path d="m15 16 3 3m-2 3 2-4 4-2m-4 6 4-4m-1 4 2-2" />
    </svg>
  );
}
const icons = [
  House,
  ListChecks,
  CalendarDays,
  Beads,
  Timer,
  ChartNoAxesColumn,
  FileChartColumn,
  NotebookPen,
  Archive,
  Settings,
];
const key = "del-1";
function backup(s: State) {
  download(
    "Roshanaye-Del.json",
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
}
function valid(s: State) {
  try {
    const strings = (obj: object) =>
      !!obj && Object.values(obj).every((x) => typeof x === "string");
    return (
      typeof s.brand === "string" &&
      typeof s.motto === "string" &&
      (!s.avatar || /^data:image\/(png|jpeg|webp);base64,/.test(s.avatar)) &&
      (!s.sound || s.sound.startsWith("data:audio/")) &&
      Number.isInteger(s.repeats) &&
      s.repeats > 0 &&
      s.repeats <= 6 &&
      Array.isArray(s.timer.laps) &&
      Number.isFinite(s.timer.spent) &&
      Number.isFinite(s.timer.since) &&
      Array.isArray(s.quiet) &&
      s.reminders.every(
        (r) => Array.isArray(r.days) && typeof r.text === "string",
      ) &&
      s.version === 1 &&
      typeof s.name === "string" &&
      Array.isArray(s.archive) &&
      s.timer &&
      s.counter &&
      Array.isArray(s.reminders) &&
      [s.course, ...s.archive].every(
        (c) =>
          typeof c.title === "string" &&
          Number.isInteger(c.start) &&
          c.start > -200000 &&
          c.start < 120000 &&
          Number.isInteger(c.count) &&
          c.count > 0 &&
          c.count <= 3660 &&
          Object.values(c.notes).every(strings) &&
          strings(c.bookmark) &&
          c.locked &&
          Array.isArray(c.logs) &&
          c.logs.every(
            (e) =>
              Number.isSafeInteger(e.delta) &&
              Number.isInteger(e.day) &&
              typeof e.kind === "string",
          ) &&
          c.acts.length >= 4 &&
          c.acts.every(
            (a) =>
              typeof a.name === "string" &&
              typeof a.description === "string" &&
              typeof a.unit === "string" &&
              a.weight > 0 &&
              a.step > 0 &&
              Number.isSafeInteger(a.target) &&
              a.target >= 0 &&
              a.digits >= 0 &&
              a.digits <= 4,
          ) &&
          Number.isFinite(calculate(c).overall),
      )
    );
  } catch {
    return false;
  }
}
export default function App() {
  const [s, S] = useState<State | null>(null),
    [saving, G] = useState(""),
    [page, P] = useState(0),
    [selected, D] = useState(0),
    [now, W] = useState(0),
    [night, N] = useState(false),
    rev = useRef(0);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme:dark)"),
      check = () => N(media.matches);
    check();
    media.addEventListener("change", check);
    const refresh = () => W(today());
    refresh();
    const timer = setInterval(refresh, 15000);
    const load = async () => {
      let v: State | undefined;
      try {
        v = await get(key);
        if (v && !valid(v)) throw Error();
        G(v ? "ذخیره شده" : "");
        P(Number(localStorage.getItem("page")) || 0);
        D(Number(localStorage.getItem("day")) || 0);
      } catch {
        G("خطا در دسترسی به حافظه");
        v = undefined;
      }
      S(v || init());
    };
    load();
    const sync = (e: StorageEvent) => {
      if (e.key === key) get<State>(key).then((v) => v && S(v));
    };
    window.addEventListener("storage", sync);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((r) =>
          r.active?.postMessage(
            performance.getEntriesByType("resource").map((r) => r.name),
          ),
        )
        .catch(() => {});
    return () => {
      window.removeEventListener("storage", sync);
      clearInterval(timer);
      media.removeEventListener("change", check);
    };
  }, []);
  function save(v: State) {
    S(v);
    const id = ++rev.current;
    G("در حال ذخیره…");
    set(key, v)
      .then(() => {
        if (rev.current === id) {
          G("ذخیره شد · " + clock(Date.now()));
          localStorage.setItem(key, uid());
        }
      })
      .catch(() => G("خطا در ذخیره‌سازی"));
  }
  if (!s || !now)
    return (
      <div className="splash">
        <img src="/mark.svg" width="84" alt="روشنای دل" />
      </div>
    );
  const c = s.course,
    d =
      selected >= c.start && selected < c.start + c.count
        ? selected
        : Math.min(c.start + c.count - 1, Math.max(now, c.start));
  return (
    <Dashboard
      {...{ s, save, page, now, d, saving }}
      dark={s.theme === "dark" || (s.theme === "auto" && night)}
      go={(p) => {
        P(p);
        window.scrollTo(0, 0);
        try {
          localStorage.setItem("page", String(p));
        } catch {}
      }}
      pick={(n) => {
        D(n);
        try {
          localStorage.setItem("day", String(n));
        } catch {}
      }}
    />
  );
}
function Dashboard({
  s,
  save,
  page,
  go,
  now,
  d,
  pick,
  dark,
  saving,
}: {
  s: State;
  save: (s: State) => void;
  page: number;
  go: (n: number) => void;
  now: number;
  d: number;
  pick: (n: number) => void;
  dark: boolean;
  saving: string;
}) {
  const [modal, M] = useState(""),
    [k, K] = useState(0),
    [toast, T] = useState(""),
    [undo, U] = useState<Entry[]>([]),
    [query, Q] = useState(""),
    [filter, F] = useState(""),
    [view, V] = useState("ماهانه"),
    [imported, I] = useState<State>(),
    [archive, H] = useState<Course>(),
    [edit, E] = useState<Entry>(),
    [replace, R] = useState(false),
    [confirm, C] = useState<{ text: string; run: () => void }>(),
    [mode, B] = useState(false),
    timer = useRef(0);
  const c = s.course,
    A = c.acts,
    a = A[k] || A[0],
    m = calculate(c, now),
    { rows, overall, elapsed, expected, end, totals } = m,
    i = d - c.start,
    row = rows[i],
    cell = row.cells[k] || row.cells[0],
    note = c.notes[d] || {},
    current = Math.max(c.start, Math.min(now, end)),
    before = now < c.start,
    after = now > end,
    dayName = d === now ? "امروز" : "روز " + fa(i + 1),
    state = before
      ? fa(c.start - now) + " روز تا شروع"
      : after
        ? "دوره پایان یافت"
        : overall >= 100
          ? "تکمیل شده"
          : `روز ${fa(elapsed)} از ${fa(c.count)}`,
    gap = overall - expected;
  const patch = (v: Partial<State>) => save({ ...s, ...v }),
    update = (v: Partial<Course>) => patch({ course: { ...c, ...v } }),
    close = () => {
      M("");
      E(undefined);
    },
    nav = (p: number) => {
      close();
      H(undefined);
      B(false);
      go(p);
    },
    ask = (text: string, run: () => void) => C({ text, run }),
    flash = (t: string, u: Entry[] = []) => {
      T(t);
      U(u);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => T(""), 3500);
    },
    open = (v: string, j = 0) => {
      K(j);
      M(v);
    },
    theme = () => patch({ theme: dark ? "light" : "dark" });
  useEffect(() => {
    if (page <= 2)
      document
        .querySelector(".days .selected")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [d, page]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") B(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  function change(
    logs: Entry[],
    added: Entry[] = [],
    extra: Partial<State> = {},
  ) {
    const locked = { ...c.locked };
    if (c.adaptive)
      for (const r of rows.filter(
        (r) => r.d < now || logs.some((e) => e.day === r.d && e.delta),
      ))
        A.forEach((a, j) => (locked[r.d + ":" + a.id] = r.cells[j].goal));
    const next = { ...c, logs, locked },
      result = calculate(next, now);
    if (result.rows.some((r) => r.cells.some((x) => x.v < 0)))
      return flash("مجموع ثبت‌ها نمی‌تواند منفی شود.");
    save({ ...s, ...extra, course: next });
    if (modal !== "history") close();
    if (overall < 100 && result.overall === 100) M("success");
    else if (row.p < 100 && result.rows[i].p === 100) M("done");
    else if (page !== 3 || !added.length) flash("تغییرات ثبت شد", added);
  }
  function record(
    items: [number, number][],
    kind = "ثبت دستی",
    extra: Partial<State> = {},
  ) {
    const added = items
      .filter(([, delta]) => delta)
      .map(([j, delta]) => ({
        id: uid(),
        at: Date.now(),
        a: A[j].id,
        day: d,
        before: row.cells[j].v,
        delta,
        kind,
      }));
    if (added.length) change([...c.logs, ...added], added, extra);
  }
  function amount(j: number, delta: number, kind?: string) {
    if (delta + row.cells[j].v < 0) return flash("مقدار نمی‌تواند منفی باشد.");
    record([[j, delta]], kind);
  }
  function remove(e: Entry) {
    change(c.logs.filter((x) => x.id !== e.id));
  }
  function toggle(j: number) {
    const x = row.cells[j];
    if (x.p < 100) return amount(j, x.goal - x.v, "تکمیل خودکار");
    const last = c.logs.findLast(
      (e) => e.day === d && e.a === A[j].id && e.kind === "تکمیل خودکار",
    );
    if (last) ask("فقط مقدار تکمیل خودکار برگردانده شود؟", () => remove(last));
    else {
      R(true);
      open("amount", j);
    }
  }
  function select(x: number, j?: number) {
    if (archive) return;
    pick(x);
    if (j === undefined) nav(1);
    else {
      R(false);
      open("amount", j);
    }
  }
  function newCourse(v: Course) {
    save({
      ...s,
      archive: [c, ...s.archive],
      course: {
        ...course(),
        acts: v.acts,
        title: v.title,
        start: v.start,
        count: v.count,
        adaptive: v.adaptive,
      },
      counter: init().counter,
      timer: init().timer,
    });
    pick(v.start);
    nav(0);
  }
  function history(short = false) {
    const ls = c.logs
      .filter(
        (e) =>
          (short
            ? e.day >= c.start && e.day <= end
            : (!filter || e.a === filter) && (mode || e.day === d)) &&
          (short ||
            [
              e.kind,
              fmt(e.day),
              A.find((a) => a.id === e.a)?.name,
              fa(Math.abs(e.delta)),
            ]
              .join(" ")
              .includes(query)),
      )
      .reverse();
    return (
      <>
        {!short && (
          <div className="line">
            <input
              placeholder="جست‌وجو"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            <select value={filter} onChange={(e) => F(e.target.value)}>
              <option value="">همه فعالیت‌ها</option>
              {A.map((a) => (
                <option value={a.id} key={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <label>
              <input type="checkbox" checked={mode} onChange={() => B(!mode)} />
              همه روزها
            </label>
          </div>
        )}
        {!ls.length ? (
          <Empty>هنوز فعالیتی ثبت نشده است.</Empty>
        ) : (
          ls.slice(0, short ? 4 : ls.length).map((e) => {
            const j = A.findIndex((x) => x.id === e.a),
              a = A[j];
            if (!a) return null;
            return (
              <div className="between log" key={e.id}>
                <div>
                  <b>
                    {a.name} ·{" "}
                    {e.seconds
                      ? duration(e.seconds)
                      : value(a, e.delta) + " " + a.unit}
                  </b>
                  <small>
                    {fmt(e.day, false)} · {clock(e.at)} · {e.kind}
                    {e.started
                      ? " · شروع " +
                        clock(e.started) +
                        " · توقف " +
                        duration(e.paused || 0)
                      : ""}
                  </small>
                </div>
                <div className="line">
                  {!e.seconds && e.day >= c.start && e.day <= end && (
                    <button
                      aria-label="ویرایش"
                      onClick={() => {
                        E(e);
                        pick(e.day);
                        R(true);
                        open("amount", j);
                      }}
                    >
                      <Pencil />
                    </button>
                  )}
                  <button
                    aria-label="حذف ثبت"
                    onClick={() => ask("این ثبت حذف شود؟", () => remove(e))}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </>
    );
  }
  const timeline = (
    <section className="panel timeline">
      <div className="between">
        <h2>
          <CalendarDays />
          روزهای دوره <span className="chip">{fa(c.count)} روزه</span>
        </h2>
        <div className="line">
          <button
            aria-label="روز قبل"
            disabled={!i}
            onClick={() => pick(d - 1)}
          >
            <ChevronRight />
          </button>
          <button
            onClick={() => {
              pick(current);
              if (now !== current) flash(state);
            }}
          >
            امروز
          </button>
          <button
            aria-label="روز بعد"
            disabled={d === end}
            onClick={() => pick(d + 1)}
          >
            <ChevronLeft />
          </button>
        </div>
      </div>
      <div className="days">
        {rows.map((r) => (
          <button
            key={r.d}
            className={
              (r.d === d ? "selected " : "") + (r.d === now ? "today" : "")
            }
            onClick={() => pick(r.d)}
            title={`روز ${fa(r.i + 1)} · ${pct(r.p)} · ${fa(r.done)} فعالیت کامل`}
          >
            <small>{r.d === now ? "امروز" : weekday(r.d)}</small>
            <b>{fmt(r.d, false)}</b>
            <Ring p={r.p}>
              {r.p === 100 ? <Check /> : r.active ? pct(r.p) : null}
            </Ring>
          </button>
        ))}
      </div>
    </section>
  );
  const hero = (
    <section className="hero">
      <div className="heroText">
        <div className="bism">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
        <h1>{c.title}</h1>
        <div className="quote">هر قدم کوچک، بخشی از یک مسیر بزرگ است.</div>
        <button className="period" onClick={() => M("plan")}>
          <CalendarDays />
          {fmt(c.start, jalYear(c.start) !== jalYear(end))} تا {fmt(end)}
          <i />
          {fa(c.count)} روزه
          <ChevronDown />
        </button>
        <div className="line">
          <button
            className="gold"
            onClick={() => {
              pick(current);
              if (after) M("plan");
              else nav(1);
            }}
          >
            {before
              ? "مشاهده برنامه"
              : after
                ? "ویرایش برنامه"
                : "ادامه برنامه امروز"}
            <ArrowLeft />
          </button>
          <button className="ghost" onClick={() => nav(6)}>
            <FileChartColumn />
            مشاهده کارنامه
          </button>
        </div>
      </div>
      <div className="total" title={`مورد انتظار: ${pct(expected)} · ${state}`}>
        <Ring hero p={overall} expected={expected}>
          <div className="ornament">✦</div>
          <strong>{pct(overall)}</strong>
          <span>پیشرفت کل</span>
          <small>
            {fa(m.goals)} از {fa(A.length)} هدف
          </small>
        </Ring>
      </div>
    </section>
  );
  const stats = (
    <div className="stats">
      {[CalendarRange, Target, Clock3, Flame].map((Icon, j) => (
        <button
          key={j}
          className="panel stat"
          onClick={() => (j === 0 ? M("plan") : nav([2, 1, 4, 5][j]))}
        >
          <div>
            <span>
              {
                [
                  "روز دوره",
                  d === now ? "پیشرفت امروز" : "پیشرفت " + dayName,
                  "زمان عبادت",
                  "استمرار",
                ][j]
              }
            </span>
            <b>
              {
                [
                  <span key="day">
                    {fa(elapsed)} <em>از</em> {fa(c.count)}
                  </span>,
                  pct(row.p),
                  row.time < 60
                    ? fa(row.time) + " ثانیه"
                    : fa(Math.floor(row.time / 60)) + " دقیقه",
                  fa(m.streak) + " روز",
                ][j]
              }
            </b>
            <small>
              {
                [
                  before || after
                    ? state
                    : fa(c.count - elapsed) + " روز باقی‌مانده",
                  `${fa(row.done)} از ${fa(A.length)} فعالیت`,
                  "کل دوره: " +
                    (m.totalTime < 60
                      ? fa(m.totalTime) + " ثانیه"
                      : fa(Math.floor(m.totalTime / 60)) + " دقیقه"),
                  "بهترین رکورد: " + fa(m.best) + " روز",
                ][j]
              }
            </small>
          </div>
          <i>
            <Icon />
          </i>
        </button>
      ))}
    </div>
  );
  const cards = (
    <>
      <div className="between sectiontitle">
        <h2>
          <BookOpen />
          {"عبادت‌های " + dayName}
        </h2>
        <button
          className="plain"
          onClick={() => {
            if (page === 0) nav(1);
            else {
              F("");
              Q("");
              M("history");
            }
          }}
        >
          {page === 0 ? "برنامه روزانه" : "تاریخچه"}
          <ChevronLeft />
        </button>
      </div>
      <div className="cols">
        {A.map((a, j) => {
          const x = row.cells[j],
            v = totals[j],
            left = x.goal - x.v,
            all = ratio(v, a.target),
            steps =
              a.id === "0"
                ? [25, 50, 100, 200]
                : a.id === "1"
                  ? [1, 5, 10]
                  : a.id === "2" || a.id === "3"
                    ? [1, 10, 100, 500, 1000]
                    : [a.step];
          return (
            <article
              className={"panel act " + (x.p === 100 ? "complete" : "")}
              key={a.id}
              style={{ "--color": a.color } as CSSProperties}
            >
              <div
                className="art"
                style={{ backgroundImage: `url(/a${a.icon}.jpg)` }}
              />
              <div className="line">
                <button
                  role="checkbox"
                  aria-checked={x.p === 100}
                  aria-label={"تکمیل " + a.name}
                  className="check"
                  onClick={() => toggle(j)}
                >
                  {x.p === 100 && <Check />}
                </button>
                <h2>{a.name}</h2>
                {x.p === 100 && <span className="chip">تکمیل شد</span>}
                <button
                  className="more"
                  aria-label="عملیات بیشتر"
                  onClick={() => open("more", j)}
                >
                  <Ellipsis />
                </button>
              </div>
              <p>{a.description}</p>
              <div className="counter">
                <strong key={x.v}>{value(a, x.v)}</strong> از {value(a, x.goal)}{" "}
                {a.unit}
              </div>
              <div className="between">
                <small>
                  {left < 0 ? "اضافه‌عملکرد: " : "مانده: "}
                  {value(a, Math.abs(left))}
                </small>
                <b>{pct(x.p)}</b>
              </div>
              <progress value={x.p} max={100} />
              <div className="line quick">
                {steps.map((n) => (
                  <button key={n} dir="ltr" onClick={() => amount(j, n)}>
                    +{value(a, n)}
                  </button>
                ))}
                {j === 2 || j === 3 ? (
                  <button
                    disabled={x.v < 100}
                    dir="ltr"
                    onClick={() => amount(j, -100)}
                  >
                    −۱۰۰
                  </button>
                ) : null}
              </div>
              <div className="line actions">
                <button aria-label="افزایش" onClick={() => amount(j, a.step)}>
                  <Plus />
                </button>
                <button
                  disabled={!x.v}
                  aria-label="کاهش"
                  onClick={() => amount(j, -Math.min(x.v, a.step))}
                >
                  <Minus />
                </button>
                <button
                  onClick={() => {
                    R(false);
                    open("amount", j);
                  }}
                >
                  ثبت دلخواه
                </button>
                <button
                  aria-label="زمان‌سنج"
                  onClick={() => {
                    if (!s.timer.started)
                      patch({ timer: { ...s.timer, a: a.id } });
                    nav(4);
                  }}
                >
                  <Timer />
                </button>
                {j > 1 && (
                  <button
                    onClick={() => {
                      patch({ counter: { ...s.counter, a: a.id } });
                      nav(3);
                    }}
                  >
                    <Beads />
                    ذکرشمار
                  </button>
                )}
              </div>
              <div className="between">
                <small>
                  کل دوره: {value(a, v)} از {value(a, a.target)} · مانده{" "}
                  {value(a, Math.max(0, a.target - v))}
                </small>
                {pct(all)}
              </div>
              <progress max="100" value={all} />
              {!j && (
                <button className="plain" onClick={() => M("bookmark")}>
                  <BookMarked />
                  {Object.values(c.bookmark).filter(Boolean).join(" · ") ||
                    "نشان مطالعه"}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
  const complete = () => {
    const todo = row.cells
      .map((x, j): [number, number] => [j, x.goal - x.v])
      .filter((x) => x[1] > 0);
    ask(
      "تکمیل " +
        fmt(d) +
        " با افزودن " +
        todo.map(([j, n]) => value(A[j], n) + " " + A[j].name).join("، ") +
        "؟",
      () => record(todo, "تکمیل خودکار"),
    );
  };
  const notes = (
    <section className="panel journal">
      <h2>
        <NotebookPen />
        امروز دلم چگونه است؟
      </h2>
      <p>
        {weekday(d)}، {fmt(d)}
      </p>
      <div className="line">
        {["بسیار آرام", "آرام", "معمولی", "خسته", "نیازمند آرامش"].map(
          (v, j) => (
            <button
              key={v}
              className={note["حال"] === v ? "primary" : ""}
              onClick={() =>
                update({ notes: { ...c.notes, [d]: { ...note, حال: v } } })
              }
            >
              <Flower2 />
              {v}
            </button>
          ),
        )}
      </div>
      {["یادداشت", "نیت", "شکرگزاری", "دعای شخصی", "تمرکز", "آرامش"]
        .slice(0, page === 7 ? 6 : 1)
        .map((v, j) => (
          <label key={j}>
            {v}
            {j > 3 ? " · " + fa(+(note[v] || 0)) + " از ۱۰" : ""}
            {j < 4 ? (
              <textarea
                value={note[v] || ""}
                onChange={(e) =>
                  update({
                    notes: {
                      ...c.notes,
                      [d]: { ...note, [v]: e.target.value },
                    },
                  })
                }
                placeholder="اینجا بنویسید…"
              />
            ) : (
              <input
                type="range"
                min={0}
                max={10}
                value={note[v] || 0}
                onChange={(e) =>
                  update({
                    notes: {
                      ...c.notes,
                      [d]: { ...note, [v]: e.target.value },
                    },
                  })
                }
              />
            )}
          </label>
        ))}
    </section>
  );
  const navigation = labels.map((l, j) => {
    const Icon = icons[j];
    return (
      <button
        key={j}
        className={page === j ? "active" : ""}
        onClick={() => nav(j)}
      >
        <Icon />
        {l}
      </button>
    );
  });
  const status = (
    <div className="panel between">
      <div>
        <h3>وضعیت برنامه</h3>
        <p>
          مورد انتظار: {pct(expected)} ·{" "}
          {gap === 0
            ? "مطابق برنامه"
            : pct(Math.abs(gap)) + (gap > 0 ? " جلوتر" : " نیازمند جبران")}
        </p>
      </div>
      <div>
        <h3>اهداف تکمیل‌شده</h3>
        <p>
          {fa(m.goals)} از {fa(A.length)} · {fa(A.length - m.goals)} باقی‌مانده
        </p>
      </div>
      <button onClick={() => M("plan")}>
        {state}
        <Pencil />
      </button>
    </div>
  );
  const downloadAll = () => backup(s);
  const archivePage = (
    <>
      {archive ? (
        <>
          <button onClick={() => H(undefined)}>
            <ArrowRight />
            آرشیو
          </button>
          <Analysis report c={archive} name={s.name} select={() => {}} />
        </>
      ) : (
        <section className="panel">
          <div className="between">
            <h2>دوره‌های پیشین</h2>
            <button className="primary" onClick={() => M("new")}>
              آرشیو و شروع دوره جدید
            </button>
          </div>
          {s.archive.length ? (
            s.archive.map((x) => (
              <div key={x.id} className="between log">
                <div>
                  <h3>{x.title}</h3>
                  {fmt(x.start)} · {pct(calculate(x).overall)}
                </div>
                <button onClick={() => H(x)}>مشاهده کارنامه</button>
                <button
                  onClick={() =>
                    ask("دوره بایگانی‌شده حذف شود؟", () => {
                      downloadAll();
                      patch({ archive: s.archive.filter((v) => v !== x) });
                    })
                  }
                >
                  <Trash2 />
                </button>
              </div>
            ))
          ) : (
            <Empty>دوره‌ای در آرشیو نیست.</Empty>
          )}
        </section>
      )}
    </>
  );
  const themes = (
    <div className="line">
      {["light", "dark", "auto"].map((t, j) => (
        <button
          key={t}
          className={s.theme === t ? "primary" : ""}
          onClick={() => patch({ theme: t })}
        >
          {["روشن", "تاریک", "خودکار"][j]}
        </button>
      ))}
    </div>
  );
  const settings = (
    <>
      <section className="panel">
        <h2>شخصی‌سازی و ظاهر</h2>
        <div className="cols">
          {(["name", "brand", "motto"] as const).map((v, j) => (
            <label key={v}>
              {["نام شما", "عنوان برنامه", "شعار"][j]}
              <input
                value={s[v]}
                onChange={(e) => patch({ [v]: e.target.value })}
              />
            </label>
          ))}
          <label>
            اندازه قلم
            <input
              type="range"
              min="90"
              max="120"
              value={s.zoom}
              onChange={(e) => patch({ zoom: +e.target.value })}
            />
          </label>
        </div>
        <label>
          تصویر پروفایل
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (
                file.size > 1000000 ||
                !["image/jpeg", "image/webp", "image/png"].includes(file.type)
              )
                return flash("تصویر معتبر کمتر از ۱ مگابایت انتخاب کنید.");
              const reader = new FileReader();
              reader.onload = () => patch({ avatar: String(reader.result) });
              reader.readAsDataURL(file);
            }}
          />
        </label>
        {themes}
        <label>
          <input
            type="checkbox"
            checked={s.reduce}
            onChange={() => patch({ reduce: !s.reduce })}
          />
          کاهش حرکت
        </label>
      </section>
      <section className="panel">
        <h2>برنامه عبادی</h2>
        <div className="line">
          <button className="primary" onClick={() => M("plan")}>
            ویرایش تاریخ و برنامه
          </button>
          <button onClick={() => M("new")}>دوره جدید</button>
          <button onClick={() => open("act", A.length)}>
            <Plus />
            فعالیت جدید
          </button>
        </div>
        {A.map((a, j) => (
          <div key={a.id} className="between log">
            {a.name} · {value(a, a.target)} {a.unit}
            <button onClick={() => open("act", j)}>
              <Pencil />
              ویرایش
            </button>
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>صدا و اعلان</h2>
        <Reminders s={s} patch={patch} flash={flash} />
      </section>
      <section className="panel">
        <h2>مدیریت اطلاعات</h2>
        <p>
          اطلاعات فقط در این مرورگر ذخیره می‌شود. پاک کردن داده‌های مرورگر ممکن
          است ثبت‌ها را حذف کند.
        </p>
        <div className="line">
          <button onClick={downloadAll}>
            <Download />
            نسخه پشتیبان
          </button>
          <button onClick={() => backup({ ...s, archive: [] })}>
            دوره فعال
          </button>
          <button onClick={() => csv(c)}>CSV</button>
          <button onClick={() => M("reset")}>بازنشانی</button>
        </div>
        <label>
          بازیابی نسخه پشتیبان
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              e.target.value = "";
              try {
                const data = JSON.parse(await file.text());
                if (!valid(data)) throw Error();
                I(data);
                M("import");
              } catch {
                flash("فایل پشتیبان معتبر نیست.");
              }
            }}
          />
        </label>
      </section>
    </>
  );
  return (
    <div
      className={"app " + (dark ? "dark " : "") + (s.reduce ? "reduce" : "")}
      style={{ fontSize: s.zoom * 0.15 + "px" }}
    >
      <aside>
        <div className="brand">
          <img src="/mark.svg" alt="" />
          <div>
            <b>{s.brand}</b>
            <small>{s.motto}</small>
          </div>
        </div>
        <nav>{navigation}</nav>
        <div className="foot">
          <button onClick={downloadAll}>
            <Download />
            نسخه پشتیبان
          </button>
          <button onClick={() => M("help")}>
            <CircleHelp />
            راهنمای استفاده
          </button>
          <div>
            <CloudCheck />
            {saving || "ذخیره خودکار فعال است"}
          </div>
        </div>
      </aside>
      <div className="mobile">
        {[0, 2, 3, 5, 10].map((j, t) => {
          const Icon = icons[j] || Menu;
          return (
            <button
              key={j}
              className={page === j ? "active" : ""}
              onClick={() => (j === 10 ? M("menu") : nav(j))}
            >
              <Icon />
              {["خانه", "تقویم", "ذکرشمار", "آمار", "بیشتر"][t]}
            </button>
          );
        })}
      </div>
      <main>
        <header>
          <div className="line">
            <h1>{labels[page]}</h1>
            <i />
            <button className="date" onClick={() => nav(2)}>
              <CalendarDays />
              {weekday(now)}، {fmt(now)}
            </button>
          </div>
          <div className="line controls">
            <button aria-label="تغییر تم" onClick={theme}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              aria-label="اعلان‌ها"
              onClick={() => M("bell")}
              className="bell"
            >
              <Bell />
              {(s.reminders.some((r) => r.on) || (!after && row.p < 100)) && (
                <i />
              )}
            </button>
            <i />
            <button
              className="profile"
              aria-label="حساب شخصی"
              onClick={() => M("profile")}
            >
              <img
                style={{ objectFit: "cover" }}
                src={s.avatar || "/avatar.jpg"}
                alt=""
              />
              <ChevronDown />
            </button>
          </div>
        </header>
        {page === 0 && (
          <>
            {hero}
            {stats}
            {timeline}
            {cards}
            {status}
            <Analysis mini c={c} select={select} />
            <div className="cols">
              {notes}
              <section className="panel">
                <h2>
                  <History />
                  آخرین فعالیت‌ها
                </h2>
                {history(true)}
                <button onClick={() => nav(4)}>
                  <Timer />
                  شروع تمرکز
                </button>
              </section>
            </div>
          </>
        )}
        {page === 1 && (
          <>
            {timeline}
            <section className="panel">
              <div className="between">
                <h2>
                  برنامه {dayName} · {fmt(d)}
                </h2>
                <button
                  className="primary"
                  disabled={row.p === 100}
                  onClick={complete}
                >
                  <Check />
                  تکمیل روز
                </button>
              </div>
              <p>
                {pct(row.p)} پیشرفت · {fa(row.done)} فعالیت کامل ·{" "}
                {fa(A.length - row.done)} مانده · {duration(row.time)} عبادت{" "}
                {i > 0 && d <= now
                  ? " · تغییر نسبت به دیروز: " +
                    fa(+(row.p - rows[i - 1].p).toFixed(2)) +
                    " واحد درصد"
                  : ""}
              </p>
              <progress value={row.p} max={100} />
            </section>
            {cards}
            <div className="line">
              <button onClick={() => nav(7)}>یادداشت و حال روز</button>
              <button onClick={() => M("time")}>ثبت زمان</button>
              <button onClick={() => nav(0)}>بازگشت به خانه</button>
            </div>
            {notes}
          </>
        )}
        {page === 2 && (
          <>
            <div className="line">
              {["ماهانه", "فهرستی", "ماتریسی", "خط زمانی"].map((x) => (
                <button
                  key={x}
                  className={view === x ? "primary" : ""}
                  onClick={() => V(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            {view === "ماهانه" ? (
              <section className="panel">
                <Month course={c} d={d} set={select} />
              </section>
            ) : view === "فهرستی" ? (
              <section className="panel">
                {rows.map((r) => (
                  <button
                    className="between wide"
                    key={r.d}
                    onClick={() => select(r.d)}
                  >
                    {weekday(r.d)} {fmt(r.d)}
                    <span>
                      {pct(r.p)} · {duration(r.time)}
                    </span>
                    <ChevronLeft />
                  </button>
                ))}
              </section>
            ) : view === "خط زمانی" ? (
              <>
                {timeline}
                <button onClick={() => nav(1)}>جزئیات {dayName}</button>
              </>
            ) : null}
            <section className="panel">
              <Matrix c={c} select={select} />
            </section>
          </>
        )}
        <Focus
          {...{ s, patch, d, page, flash, change }}
          add={(j, n) => amount(j, n, "ذکرشمار")}
          custom={() => open("act", A.length)}
        />
        {(page === 5 || page === 6) && (
          <Analysis
            key={page + c.id + c.count}
            c={c}
            select={select}
            name={s.name}
            report={page === 6}
          />
        )}
        {page === 7 && (
          <>
            {timeline}
            {notes}
            <section className="panel">
              <h2>دفترچه من</h2>
              {Object.values(c.notes).filter((v) => v.حال).length >= 2 && (
                <>
                  <h3>روند حال روزانه</h3>
                  <div className="days" style={{ alignItems: "end" }}>
                    {rows.map((r) => {
                      const mood = c.notes[r.d]?.حال,
                        j = [
                          "نیازمند آرامش",
                          "خسته",
                          "معمولی",
                          "آرام",
                          "بسیار آرام",
                        ].indexOf(mood);
                      return j < 0 ? null : (
                        <button
                          key={r.i}
                          onClick={() => pick(r.d)}
                          title={mood}
                          style={{
                            height: 65 + j * 21,
                            minHeight: 0,
                            background: "var(--soft)",
                            fontSize: 12,
                          }}
                        >
                          {mood}
                          <small>{fmt(r.d, false)}</small>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              <input
                placeholder="جست‌وجو در یادداشت‌ها"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              {Object.entries(c.notes)
                .filter(([, v]) => Object.values(v).join(" ").includes(query))
                .map(([n, v]) => (
                  <button
                    key={n}
                    className="wide"
                    disabled={+n < c.start || +n > end}
                    onClick={() => {
                      pick(+n);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {fmt(+n)} · {Object.values(v).join(" · ").slice(0, 80)}
                  </button>
                ))}
              {!Object.keys(c.notes).length && (
                <Empty>هنوز یادداشتی ثبت نشده است.</Empty>
              )}
            </section>
          </>
        )}
        {page === 8 && archivePage}
        {page === 9 && settings}
      </main>
      {modal && (
        <Modal
          title={
            (
              {
                menu: "فهرست",
                bell: "اعلان‌ها و یادآوری‌ها",
                profile: s.name || "پروفایل من",
                help: "راهنمای استفاده",
                plan: "ویرایش دوره",
                new: "آرشیو و شروع دوره جدید",
                amount: a.name + " · " + fmt(d, false),
                act: k === A.length ? "فعالیت جدید" : "ویرایش فعالیت",
                bookmark: "محل ادامه تلاوت",
                more: a.name,
                history: "تاریخچه ثبت‌ها",
                done: "امروز را کامل کردی",
                success: "ماشاءالله، برنامه " + fa(c.count) + " روزه کامل شد",
                reset: "آیا از بازنشانی برنامه مطمئن هستید؟",
                import: "بازیابی اطلاعات",
                time: "ثبت زمان عبادت",
              } as Record<string, string>
            )[modal]
          }
          close={close}
        >
          {modal === "menu" && (
            <nav>
              {navigation}
              <button onClick={() => M("help")}>راهنما</button>
            </nav>
          )}
          {modal === "profile" && (
            <>
              <p>{saving || "ذخیره خودکار فعال است"}</p>
              {themes}
              <button onClick={() => nav(9)}>تنظیمات شخصی</button>
            </>
          )}
          {modal === "help" && (
            <>
              <p>
                از بخش تنظیمات، شروع و مدت دوره و هدف‌ها را تعیین کنید. روز
                دلخواه را انتخاب و مقدار عبادت را با دکمه‌های کارت ثبت کنید. تیک
                کنار عنوان فقط باقی‌ماندهٔ هدف را اضافه می‌کند.
              </p>
              <p>
                ثبت‌ها متعلق به روز انتخاب‌شده‌اند، حتی اگر تاریخ آن با امروز
                فرق داشته باشد. برای اصلاح یا حذف به تاریخچه بروید. اطلاعات در
                این مرورگر می‌ماند؛ مرتب نسخه پشتیبان بگیرید.
              </p>
              <p>
                برای نصب، از منوی مرورگر گزینهٔ افزودن به صفحه اصلی را انتخاب
                کنید. برای خروجی PDF در کارنامه گزینهٔ ذخیره به‌عنوان PDF را در
                پنجره چاپ بزنید.
              </p>
              <button onClick={downloadAll}>پشتیبان‌گیری</button>
            </>
          )}
          {modal === "bell" && (
            <>
              <p>
                {state} · {fa(A.length - row.done)} فعالیت باقی‌مانده برای{" "}
                {dayName}
              </p>
              <Reminders s={s} patch={patch} flash={flash} />
            </>
          )}
          {modal === "plan" && (
            <Planner
              c={c}
              apply={(v) => {
                update(v);
                pick(Math.min(v.start + v.count - 1, Math.max(v.start, now)));
                close();
              }}
            />
          )}
          {modal === "new" && (
            <>
              <p>دوره فعلی بایگانی و زمان‌سنج بازنشانی می‌شود.</p>
              <Planner
                c={{
                  ...course(),
                  acts: A,
                  start: now,
                  count: c.count,
                  adaptive: c.adaptive,
                }}
                apply={newCourse}
              />
            </>
          )}
          {modal === "act" && (
            <EditAct
              act={A[k]}
              apply={(x) => {
                const acts = [...A];
                acts[k] = x;
                update({ acts, locked: {} });
                close();
              }}
            />
          )}
          {modal === "amount" && (
            <Amount
              a={a}
              v={edit ? Math.abs(edit.delta) : cell.v}
              goal={cell.goal}
              replace={replace}
              save={(n) => {
                if (edit) {
                  change(
                    c.logs.map((x) =>
                      x.id === edit.id
                        ? { ...x, delta: x.delta + Math.sign(x.delta) * n }
                        : x,
                    ),
                  );
                } else amount(k, n);
              }}
            />
          )}
          {modal === "more" && (
            <div className="menu">
              <button
                onClick={() => {
                  R(true);
                  M("amount");
                }}
              >
                اصلاح مقدار
              </button>
              <button
                onClick={() => {
                  F(a.id);
                  Q("");
                  B(false);
                  M("history");
                }}
              >
                تاریخچه
              </button>
              <button onClick={() => M("act")}>تنظیم هدف و گام</button>
              <button
                disabled={!cell.v}
                onClick={() =>
                  ask("شمارنده این روز صفر شود؟", () =>
                    amount(k, -cell.v, "بازنشانی"),
                  )
                }
              >
                بازنشانی شمارنده روز
              </button>
            </div>
          )}
          {modal === "bookmark" &&
            ["جزء", "صفحه", "سوره", "آیه"].map((v) => (
              <label key={v}>
                {v}
                <input
                  value={c.bookmark[v] || ""}
                  onChange={(e) =>
                    update({ bookmark: { ...c.bookmark, [v]: e.target.value } })
                  }
                />
              </label>
            ))}
          {modal === "history" && history()}
          {modal === "time" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  seconds = num(String(f.get("minutes"))) * 60;
                if (!(seconds > 0 && seconds <= 86400))
                  return flash("زمان نامعتبر است");
                change([
                  ...c.logs,
                  {
                    a: String(f.get("a")),
                    delta: 0,
                    before: 0,
                    id: uid(),
                    at: Date.now(),
                    day: d,
                    seconds,
                    kind: "زمان دستی",
                  },
                ]);
              }}
            >
              <select name="a">
                {A.map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <input name="minutes" placeholder="تعداد دقیقه" />
              <button className="primary">ثبت زمان</button>
            </form>
          )}
          {(modal === "success" || modal === "done") && (
            <div className="center">
              <Sparkles className="shimmer" />
              <h3>یک روز دیگر با آرامش و نیت زیبا پشت سر گذاشتی.</h3>
              <p>
                {fa(m.complete)} روز کامل · {duration(m.totalTime)} زمان عبادت ·{" "}
                {fa(m.streak)} روز استمرار
              </p>
              <button className="primary" onClick={() => nav(6)}>
                مشاهده کارنامه
              </button>
              <button onClick={() => M("new")}>دوره جدید</button>
            </div>
          )}
          {modal === "import" && imported && (
            <>
              <p>
                {imported.course.title} · {fa(imported.archive.length + 1)} دوره
                · {fa(imported.course.logs.length)} ثبت فعال
              </p>
              <button
                onClick={() => {
                  patch({
                    archive: [
                      imported.course,
                      ...imported.archive,
                      ...s.archive,
                    ].map((x) => ({ ...x, id: uid() })),
                  });
                  close();
                }}
              >
                ادغام به صورت آرشیو مستقل
              </button>
              <button
                onClick={() =>
                  ask("تمام اطلاعات جایگزین شود؟", () => {
                    downloadAll();
                    save(imported);
                    nav(0);
                  })
                }
              >
                جایگزینی
              </button>
            </>
          )}
          {modal === "reset" && (
            <div className="menu">
              <p>
                با بازنشانی، اطلاعات انتخاب‌شده حذف خواهد شد. ابتدا نسخه پشتیبان
                دریافت کنید.
              </p>
              <button onClick={downloadAll}>دریافت نسخه پشتیبان</button>
              <button onClick={() => M("new")}>آرشیو و شروع دوره جدید</button>
              {[
                "بازنشانی " + dayName,
                "بازنشانی دوره فعلی",
                "حذف تمام اطلاعات",
              ].map((v, j) => (
                <button
                  key={v}
                  onClick={() =>
                    ask(v + "؟", () => {
                      const run = () => {
                        downloadAll();
                        const notes = { ...c.notes };
                        delete notes[d];
                        save(
                          j === 2
                            ? init()
                            : {
                                ...s,
                                course:
                                  j === 1
                                    ? {
                                        ...c,
                                        notes: {},
                                        bookmark: {},
                                        logs: [],
                                        locked: {},
                                      }
                                    : {
                                        ...c,
                                        notes,
                                        logs: c.logs.filter((e) => e.day !== d),
                                      },
                                timer: init().timer,
                                counter: init().counter,
                              },
                        );
                        nav(0);
                      };
                      if (j === 2)
                        ask("همه دوره‌ها و تنظیمات برای همیشه حذف شوند؟", run);
                      else run();
                    })
                  }
                >
                  {v}
                </button>
              ))}
              <button onClick={close}>انصراف</button>
            </div>
          )}
        </Modal>
      )}
      {confirm && (
        <Modal title="تأیید تغییرات" close={() => C(undefined)}>
          <p>{confirm.text}</p>
          <div className="cols">
            <button
              className="primary"
              onClick={() => {
                C(undefined);
                confirm.run();
              }}
            >
              تأیید
            </button>
            <button onClick={() => C(undefined)}>انصراف</button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
          {undo.length > 0 && (
            <button
              onClick={() => {
                if (undo.some((v) => c.logs.includes(v)))
                  change(c.logs.filter((v) => !undo.includes(v)));
                T("");
              }}
            >
              <Undo2 />
              برگردان
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function jalYear(n: number) {
  return fmt(n).split(" ").pop();
}
