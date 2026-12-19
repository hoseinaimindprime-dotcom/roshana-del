import { useEffect, useRef, useState, ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  Plus,
  CalendarDays,
  Leaf,
  Star,
} from "lucide-react";
import {
  Act,
  Course,
  fa,
  seq,
  num,
  fmt,
  date,
  jal,
  months,
  week,
  today,
  calculate,
  value,
  uid,
  weekday,
  pct,
} from "./engine";
export function Ring({
  p,
  expected = 0,
  hero = false,
  children,
}: {
  p: number;
  expected?: number;
  hero?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={"ring " + (hero ? "ornate" : "")}>
      <svg viewBox="0 0 220 220">
        <defs>
          <linearGradient id="gold">
            <stop stopColor="#f6d086" />
            <stop offset="1" stopColor="#a7e1bf" />
          </linearGradient>
        </defs>
        {hero && (
          <>
            <circle
              cx="110"
              cy="110"
              r="107"
              stroke="#f3d69066"
              strokeWidth=".7"
            />
            <circle
              cx="110"
              cy="110"
              r="101"
              stroke="#f5d38f"
              strokeWidth="5"
              strokeDasharray="1 5.347"
            />
            <circle
              cx="110"
              cy="110"
              r="80"
              stroke="#efd7a354"
              strokeDasharray="2 5"
              strokeWidth="1"
            />
            <circle
              cx="110"
              cy="110"
              r="80"
              pathLength="100"
              stroke="#ffc76e"
              strokeWidth="2"
              strokeDasharray={`${expected} 100`}
              transform="rotate(-90 110 110)"
            />
          </>
        )}
        <g strokeWidth={hero ? 10 : 19}>
          <circle
            cx="110"
            cy="110"
            r="92"
            stroke={hero ? "#b5daca50" : "currentColor"}
            opacity={hero ? 1 : 0.18}
          />
          <circle
            cx="110"
            cy="110"
            r="92"
            stroke={hero ? "url(#gold)" : "currentColor"}
            pathLength="100"
            strokeDasharray={`${p} 100`}
            transform="rotate(-90 110 110)"
            strokeLinecap={p || hero ? "round" : "butt"}
          />
        </g>
        {hero && <circle cx="110" cy="18" r="5" fill="#ffdb90" />}
      </svg>
      <div>{children}</div>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="between">
          <h2>{title}</h2>
          <button onClick={close} aria-label="بستن">
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Leaf />
      {children}
    </div>
  );
}
export function Month({
  d,
  set,
  course,
}: {
  d: number;
  set: (n: number) => void;
  course?: Course;
}) {
  const [first, F] = useState(d);
  const { jy, jm } = jal(first),
    start = date(jy, jm, 1),
    next = date(jm === 12 ? jy + 1 : jy, (jm % 12) + 1, 1),
    rows = course && calculate(course).rows;
  return (
    <div className="month">
      <div className="between">
        <button aria-label="ماه قبل" onClick={() => F(start - 1)}>
          <ChevronRight />
        </button>
        {months[jm - 1]} {fa(jy)}
        <button aria-label="ماه بعد" onClick={() => F(next)}>
          <ChevronLeft />
        </button>
      </div>
      <div className="seven">
        {week.map((w) => (
          <small key={w}>{w[0]}</small>
        ))}
        {seq((start + 5) % 7).map((i) => (
          <span key={"w" + i} />
        ))}
        {seq(next - start).map((i) => {
          const x = start + i,
            r = rows?.[x - (course?.start || 0)];
          return (
            <button
              key={i}
              disabled={!!course && !r}
              className={x === d ? "primary" : r ? "soft" : ""}
              onClick={() => set(x)}
            >
              {fa(i + 1)}
              {r && <small>{pct(r.p)}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function Planner({
  c,
  apply,
}: {
  c: Course;
  apply: (v: Course) => void;
}) {
  const [v, V] = useState({ ...c, locked: {} }),
    [picker, P] = useState(""),
    [error, E] = useState(""),
    end = v.start + v.count - 1,
    valid = v.count >= 1 && v.count <= 3660 && Number.isInteger(v.count),
    rows = valid ? calculate(v).rows : [];
  return (
    <>
      <label>
        عنوان دوره
        <input
          value={v.title}
          onChange={(e) => V({ ...v, title: e.target.value })}
        />
      </label>
      <div className="cols">
        <button onClick={() => P("start")}>
          <CalendarDays />
          شروع: {fmt(v.start)}
        </button>
        <button onClick={() => P("end")}>
          پایان: {valid ? fmt(end) : "—"}
        </button>
      </div>
      {picker && (
        <Month
          key={picker}
          d={picker === "start" || !valid ? v.start : end}
          set={(x) => {
            if (picker === "end" && x < v.start)
              return E("تاریخ پایان پیش از شروع است");
            V(
              picker === "start"
                ? { ...v, start: x }
                : { ...v, count: x - v.start + 1 },
            );
            P("");
            E("");
          }}
        />
      )}
      <div className="line">
        <button className="soft" onClick={() => V({ ...v, start: today() })}>
          شروع از امروز
        </button>
        {[7, 9, 14, 21, 30, 40].map((n) => (
          <button
            key={n}
            className={v.count === n ? "primary" : ""}
            onClick={() => V({ ...v, count: n })}
          >
            {fa(n)} روزه
          </button>
        ))}
      </div>
      <label>
        تعداد روز
        <input
          type="number"
          min="1"
          value={v.count || ""}
          onChange={(e) => V({ ...v, count: +e.target.value })}
        />
      </label>
      <label>
        روش برنامه‌ریزی
        <select
          value={+v.adaptive}
          onChange={(e) => V({ ...v, adaptive: !!+e.target.value })}
        >
          <option value="0">ثابت</option>
          <option value="1">تطبیقی · تقسیم مجدد مانده بین روزهای بعد</option>
        </select>
      </label>
      <b>پیش‌نمایش اهداف روزانه</b>
      <div className="scroll short">
        <table>
          <thead>
            <tr>
              <th>تاریخ</th>
              {v.acts.map((a) => (
                <th key={a.id}>{a.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.d}>
                <td>{fmt(r.d, false)}</td>
                {v.acts.map((a, k) => (
                  <td key={a.id}>{value(a, r.cells[k].goal)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {error ||
          (!valid
            ? "مدت باید بین ۱ و ۳۶۶۰ روز باشد."
            : "با تأیید، اهداف گذشته نیز بازمحاسبه می‌شوند. ثبت‌ها بر اساس تاریخ اصلی حفظ می‌شوند و تاریخ‌های خارج از بازه در جمع دوره نمی‌آیند.")}
      </p>
      <button
        disabled={!valid || !v.title.trim() || !!error}
        className="primary wide"
        onClick={() => apply(v)}
      >
        تأیید برنامه
      </button>
    </>
  );
}
export function EditAct({
  act,
  apply,
}: {
  act?: Act;
  apply: (a: Act) => void;
}) {
  const a = act || {
    name: "",
    target: 100,
    digits: 0,
    step: 1,
    weight: 1,
    unit: "مرتبه",
    id: uid(),
    icon: 3,
    color: "#277461",
    description: "",
  };
  const [v, V] = useState({
      ...a,
      target: String(a.target / 10 ** a.digits),
      step: String(a.step / 10 ** a.digits),
    }),
    target = num(v.target, v.digits),
    step = num(v.step, v.digits);
  return (
    <>
      <div className="cols">
        {(
          ["name", "unit", "target", "step", "description", "color"] as const
        ).map((k, i) => (
          <label key={k}>
            {
              [
                "عنوان",
                "واحد",
                "هدف کل",
                "گام افزایش",
                "شرح یا عبارت ذکر",
                "رنگ",
              ][i]
            }
            <input
              type={k === "color" ? "color" : "text"}
              value={v[k]}
              onChange={(e) => V({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          وزن
          <input
            type="number"
            value={v.weight}
            onChange={(e) => V({ ...v, weight: +e.target.value })}
          />
        </label>
        <label>
          اعشار
          <select
            disabled={!!act}
            value={v.digits}
            onChange={(e) => V({ ...v, digits: +e.target.value })}
          >
            {seq(5).map((i) => (
              <option key={i} value={i}>
                {fa(i)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="line">
        {seq(4).map((i) => (
          <button
            key={i}
            className={v.icon === i ? "primary" : ""}
            onClick={() => V({ ...v, icon: i })}
          >
            <img width="52" alt={"طرح " + fa(i + 1)} src={`/a${i}.jpg`} />
          </button>
        ))}
      </div>
      <button
        className="primary wide"
        disabled={
          !v.name.trim() ||
          !v.unit.trim() ||
          !(step > 0 && target >= 0 && v.weight > 0)
        }
        onClick={() => apply({ ...v, target, step })}
      >
        ذخیره و محاسبه مجدد اهداف
      </button>
    </>
  );
}
export function Amount({
  a,
  v,
  goal,
  save,
  replace = false,
}: {
  a: Act;
  v: number;
  goal: number;
  save: (n: number) => void;
  replace?: boolean;
}) {
  const [s, S] = useState(""),
    [rep, R] = useState(replace),
    x = num(s, a.digits),
    final = x + (rep ? 0 : v);
  return (
    <>
      <div className="cols">
        <button className={!rep ? "primary" : ""} onClick={() => R(false)}>
          افزودن
        </button>
        <button className={rep ? "primary" : ""} onClick={() => R(true)}>
          جایگزینی
        </button>
      </div>
      <label>
        مقدار ({a.unit})
        <input
          autoFocus
          inputMode="decimal"
          value={s}
          onChange={(e) => S(e.target.value)}
        />
      </label>
      <p>
        فعلی: {value(a, v)} · هدف: {value(a, goal)}
      </p>
      <b>
        {isNaN(x)
          ? s
            ? "مقدار یا تعداد اعشار نامعتبر است"
            : "مقدار را وارد کنید"
          : "مقدار نهایی: " + value(a, final)}
      </b>
      <div className="cols">
        <button
          disabled={!(final >= 0) || final === v}
          className="primary"
          onClick={() => save(final - v)}
        >
          ثبت مقدار
        </button>
        <button disabled={goal <= v} onClick={() => save(goal - v)}>
          <Check />
          تکمیل هدف
        </button>
      </div>
    </>
  );
}
