import { toJalaali, toGregorian, isValidJalaaliDate } from "jalaali-js";
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i),
  sum = (a: number[]) => a.reduce((x, y) => x + y, 0),
  fa = (n: number) => n.toLocaleString("fa-IR", { maximumFractionDigits: 4 }),
  pct = (n: number) => fa(+n.toFixed(2)) + "٪",
  uid = () => Math.random().toString(36).slice(2) + Date.now();
export function num(s: string, d = 0) {
  const v = s
    .trim()
    .replace(/[۰-۹٠-٩]/g, (x) => String(x.charCodeAt(0) % 16))
    .replace("٫", ".")
    .replace(/٬/g, "");
  return /^\d+(\.\d+)?$/.test(v) &&
    (v.split(".")[1]?.length || 0) <= d &&
    +v * 10 ** d < 1e13
    ? Math.round(+v * 10 ** d)
    : NaN;
}
export const ms = 86400000,
  day = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / ms;
export function today() {
  const t = new Date();
  return day(t.getFullYear(), t.getMonth() + 1, t.getDate());
}
export function jal(n: number) {
  let t = new Date(n * ms);
  return toJalaali(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
export function date(y: number, m: number, d: number) {
  if (!isValidJalaaliDate(y, m, d)) return NaN;
  const { gy, gm, gd } = toGregorian(y, m, d);
  return day(gy, gm, gd);
}
export const months =
    "فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند".split(
      " ",
    ),
  week = "شنبه یکشنبه دوشنبه سه‌شنبه چهارشنبه پنجشنبه جمعه".split(" "),
  weekday = (n: number) => week[(n + 5) % 7];
export function fmt(n: number, year = true) {
  const { jy, jm, jd } = jal(n);
  return `${fa(jd)} ${months[jm - 1]}${year ? " " + fa(jy).replaceAll("٬", "") : ""}`;
}
export const clock = (n: number) =>
    new Date(n).toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  duration = (s: number) =>
    [s / 3600, (s % 3600) / 60, s % 60]
      .map((v) => fa(Math.floor(v)).padStart(2, "۰"))
      .join(":");
export const activities = [
  "ختم قرآن کریم",
  "حدیث شریف کساء",
  "استغفار",
  "صلوات",
].map((name, i) => ({
  id: String(i),
  name,
  unit: i ? "مرتبه" : "جزء",
  target: [3000, 100, 30000, 14000][i],
  digits: i ? 0 : 2,
  step: i ? 1 : 25,
  weight: 1,
  description: [
    "تلاوت قرآن کریم",
    "قرائت حدیث کساء",
    "أَسْتَغْفِرُ اللَّهَ رَبِّي وَأَتُوبُ إِلَيْهِ",
    "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَآلِ مُحَمَّدٍ",
  ][i],
  color: ["#22775e", "#b58b43", "#7b9154", "#25878a"][i],
  icon: i,
}));
export type Act = (typeof activities)[number];
export type Entry = {
  id: string;
  day: number;
  a: string;
  at: number;
  delta: number;
  before: number;
  kind: string;
  seconds?: number;
  started?: number;
  paused?: number;
};
export type Note = Record<string, string>;
export function course() {
  return {
    id: uid(),
    title: "برنامه عبادی من",
    start: date(1405, 7, 18),
    count: 9,
    adaptive: false,
    acts: structuredClone(activities),
    logs: [] as Entry[],
    notes: {} as Record<number, Note>,
    bookmark: {} as Note,
    locked: {} as Record<string, number>,
  };
}
export type Course = ReturnType<typeof course>;
export const value = (a: Act, v: number) => fa(v / 10 ** a.digits),
  ratio = (x: number, t: number) => (t ? Math.min(100, (x / t) * 100) : 100);
export function share(t: number, n: number, i: number) {
  return Math.ceil((t * (i + 1)) / n) - Math.ceil((t * i) / n);
}
export function calculate(c: Course, now = today()) {
  const days = seq(c.count).map((i) => c.start + i),
    A = c.acts,
    raw = days.map(() => A.map(() => 0)),
    time = days.map(() => 0),
    totals = A.map(() => 0),
    idx = new Map(A.map((a, i) => [a.id, i]));
  for (const e of c.logs) {
    let i = e.day - c.start,
      k = idx.get(e.a);
    if (raw[i] && k !== undefined) {
      raw[i][k] += e.delta;
      time[i] += e.seconds || 0;
    }
  }
  const mean = (r: number[]) => {
    const w = A.map((a) => (a.target ? a.weight : 0));
    return sum(w) ? sum(r.map((x, k) => x * w[k])) / sum(w) : 0;
  };
  const horizon = A.map((_, k) =>
    Math.min(
      c.count - 1,
      Math.max(
        -1,
        now - c.start - 1,
        raw.findLastIndex((r) => r[k] > 0),
      ),
    ),
  );
  const rows = days.map((d, i) => {
    const cells = A.map((a, k) => {
      const v = raw[i][k],
        goal = c.adaptive
          ? (c.locked[d + ":" + a.id] ??
            share(
              Math.max(0, a.target - totals[k]),
              c.count - Math.min(i, horizon[k] + 1),
              Math.max(0, i - horizon[k] - 1),
            ))
          : share(a.target, c.count, i);
      totals[k] += v;
      return {
        v,
        goal,
        p: ratio(v, goal),
        total: totals[k],
        all: ratio(totals[k], a.target),
      };
    });
    return {
      d,
      i,
      cells,
      time: time[i],
      p: mean(cells.map((x) => x.p)),
      acc: mean(cells.map((x) => x.all)),
      done: cells.filter((x) => x.p === 100).length,
      active: time[i] > 0 || cells.some((x) => x.v > 0),
    };
  });
  let streak = 0,
    best = 0;
  for (const r of rows) {
    if (r.d > now) break;
    if (r.active) streak++;
    else if (r.d < now) streak = 0;
    best = Math.max(best, streak);
  }
  const elapsed = Math.max(0, Math.min(c.count, now - c.start + 1)),
    overall = rows[c.count - 1].acc,
    expected = (100 * elapsed) / c.count;
  return {
    rows,
    totals,
    overall,
    elapsed,
    expected,
    best,
    streak,
    totalTime: sum(time),
    end: c.start + c.count - 1,
    complete: rows.filter((r) => r.p === 100).length,
    goals: A.filter((a, i) => totals[i] >= a.target).length,
  };
}
export const init = () => ({
  version: 1,
  course: course(),
  archive: [] as Course[],
  name: "",
  avatar: "",
  brand: "روشنای دل",
  motto: "همراه من در مسیر بندگی",
  theme: "auto",
  zoom: 100,
  reduce: false,
  accent: "",
  volume: 40,
  tone: 528,
  repeats: 2,
  vibrate: false,
  click: false,
  sound: "",
  quiet: ["22:00", "06:00"],
  reminders: [] as {
    id: string;
    time: string;
    text: string;
    days: number[];
    on: boolean;
  }[],
  timer: {
    mode: 0,
    a: "0",
    minutes: 10,
    rest: 3,
    cycles: 3,
    phase: 0,
    started: 0,
    since: 0,
    spent: 0,
    laps: [] as number[],
    note: "",
    d: 0,
  },
  counter: { a: "2", goal: 100, step: 1, multiple: 33, start: 0, d: 0 },
});
export type State = ReturnType<typeof init>;
