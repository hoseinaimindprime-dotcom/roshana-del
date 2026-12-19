import { useEffect, useState, useRef, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import {
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  RotateCcw,
  Check,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Entry,
  State,
  calculate,
  clock,
  duration,
  fa,
  fmt,
  ratio,
  uid,
  value,
  week,
  seq,
  init,
  today,
} from "./engine";
import { Modal, Ring, Empty } from "./ui";
let ctx: AudioContext | undefined, player: HTMLAudioElement | undefined;
function unlock() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
  } catch {}
}
function stop() {
  player?.pause();
  ctx?.close().catch(() => {});
  ctx = undefined;
}
export function beep(s: State, tap = false) {
  if (s.vibrate) navigator.vibrate?.(tap ? 20 : 250);
  if (!s.volume) return;
  unlock();
  if (s.sound && !tap) {
    player = new Audio(s.sound);
    player.volume = s.volume / 100;
    player.play().catch(() => {});
    return;
  }
  const ac = ctx;
  if (!ac) return;
  for (let i = 0; i < (tap ? 1 : s.repeats); i++) {
    const t = ac.currentTime + i * 1.35,
      g = ac.createGain(),
      o = ac.createOscillator();
    o.frequency.value = s.tone * (i % 2 ? 1.5 : 1);
    o.connect(g);
    g.connect(ac.destination);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(s.volume / 350, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (tap ? 0.09 : 1.25));
    o.start(t);
    o.stop(t + (tap ? 0.1 : 1.3));
  }
}
function notify(text: string) {
  try {
    if (Notification.permission === "granted")
      new Notification("روشنای دل", { body: text, icon: "/small.png" });
  } catch {}
}
type Common = {
  s: State;
  patch: (v: Partial<State>) => void;
  flash: (t: string) => void;
};
export function Reminders({ s, patch, flash }: Common) {
  const [r, R] = useState({
    id: "",
    time: "18:00",
    text: "تکمیل برنامه روزانه",
    days: seq(7),
    on: true,
  });
  return (
    <>
      <div className="cols">
        <label>
          نوع زنگ
          <select
            value={s.tone}
            onChange={(e) => patch({ tone: +e.target.value, sound: "" })}
          >
            {[396, 528, 880].map((v, j) => (
              <option key={v} value={v}>
                {["ناقوس آرام", "ملایم", "کریستالی"][j]}
              </option>
            ))}
          </select>
        </label>
        <label>
          بلندی صدا · {fa(s.volume)}
          <input
            type="range"
            value={s.volume}
            onChange={(e) => patch({ volume: +e.target.value })}
          />
        </label>
        <label>
          تعداد تکرار
          <select
            value={s.repeats}
            onChange={(e) => patch({ repeats: +e.target.value })}
          >
            {seq(6).map((i) => (
              <option key={i} value={i + 1}>
                {fa(i + 1)}
              </option>
            ))}
          </select>
        </label>
        <label>
          صدای شخصی
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 2000000) return flash("حداکثر حجم ۲ مگابایت است");
              const reader = new FileReader();
              reader.onload = () => patch({ sound: String(reader.result) });
              reader.readAsDataURL(f);
            }}
          />
        </label>
      </div>
      <div className="line">
        <button onClick={() => beep(s)}>آزمایش صدا</button>
        <button onClick={stop}>توقف</button>
        <label>
          <input
            type="checkbox"
            checked={s.vibrate}
            onChange={() => patch({ vibrate: !s.vibrate })}
          />
          لرزش
        </label>
        <label>
          <input
            type="checkbox"
            checked={s.click}
            onChange={() => patch({ click: !s.click })}
          />
          صدای شمارش
        </label>
      </div>
      <h3>یادآوری هفتگی</h3>
      <p>
        در صورت بسته یا معلق بودن مرورگر، پخش صدا و اعلان تضمین نمی‌شود. برای
        فعال شدن صدا ابتدا صفحه را لمس کنید.
      </p>
      <div className="cols">
        <select
          value={r.text}
          onChange={(e) => R({ ...r, text: e.target.value })}
        >
          {[
            "تکمیل برنامه روزانه",
            "عبادت‌های باقی‌مانده",
            ...s.course.acts.map((a) => a.name),
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <input
          type="time"
          value={r.time}
          onChange={(e) => R({ ...r, time: e.target.value })}
        />
      </div>
      <div className="line">
        {week.map((w, j) => (
          <button
            key={j}
            className={r.days.includes(j) ? "primary" : ""}
            onClick={() =>
              R({
                ...r,
                days: r.days.includes(j)
                  ? r.days.filter((v) => v !== j)
                  : [...r.days, j],
              })
            }
          >
            {w}
          </button>
        ))}
      </div>
      <div className="line">
        <button
          className="primary"
          disabled={!r.time || !r.days.length}
          onClick={() => {
            patch({
              reminders: [
                ...s.reminders.filter((v) => v.id !== r.id),
                { ...r, id: uid() },
              ],
            });
            R({ ...r, id: "" });
          }}
        >
          {r.id ? "ثبت ویرایش" : "افزودن یادآوری"}
        </button>
        <button
          onClick={async () => {
            try {
              flash(
                (await Notification.requestPermission()) === "granted"
                  ? "اعلان فعال شد"
                  : "اعلان فقط درون برنامه",
              );
            } catch {
              flash("اعلان فقط درون برنامه");
            }
          }}
        >
          مجوز اعلان مرورگر
        </button>
      </div>
      {s.reminders.map((v) => (
        <div className="between log" key={v.id}>
          <button onClick={() => R(v)}>
            {v.text} · {v.time}
          </button>
          <button
            onClick={() =>
              patch({
                reminders: s.reminders.map((x) =>
                  x === v ? { ...x, on: !x.on } : x,
                ),
              })
            }
          >
            {v.on ? "فعال" : "خاموش"}
          </button>
          <button
            onClick={() => {
              if (confirm("حذف یادآوری؟"))
                patch({ reminders: s.reminders.filter((x) => x !== v) });
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <div className="cols">
        {s.quiet.map((v, i) => (
          <label key={i}>
            {i ? "پایان سکوت" : "شروع سکوت"}
            <input
              type="time"
              value={v}
              onChange={(e) =>
                patch({
                  quiet: s.quiet.map((x, j) => (i === j ? e.target.value : x)),
                })
              }
            />
          </label>
        ))}
      </div>
    </>
  );
}
export function Focus({
  s,
  patch,
  d,
  page,
  flash,
  change,
  add,
  custom,
}: Common & {
  d: number;
  page: number;
  change: (logs: Entry[], added: Entry[], extra: Partial<State>) => void;
  add: (j: number, n: number) => void;
  custom: () => void;
}) {
  const [now, W] = useState(0),
    [full, F] = useState(false),
    [alert, L] = useState(""),
    [snooze, Z] = useState(0),
    [config, G] = useState(false),
    last = useRef(""),
    handled = useRef(0);
  const t = s.timer,
    q = s.counter,
    c = s.course,
    A = c.acts,
    counter = page === 3,
    id = counter ? q.a : t.a,
    k = Math.max(
      0,
      A.findIndex((a) => a.id === id),
    ),
    a = A[k],
    rest = t.mode === 2 && t.phase % 2 === 1,
    limit = (rest ? t.rest : t.minutes) * 60000,
    elapsed = t.spent + (t.since ? Math.max(0, now - t.since) : 0),
    watch = t.mode === 1,
    ended = !watch && !!t.since && elapsed >= limit,
    seconds = Math.floor(
      (watch ? elapsed : Math.max(0, limit - elapsed) + 999) / 1000,
    ),
    active = page === 3 || page === 4;
  const timer = (v: Partial<typeof t>) => patch({ timer: { ...t, ...v } }),
    counterSet = (v: Partial<typeof q>) => patch({ counter: { ...q, ...v } }),
    reset = { since: 0, started: 0, spent: 0, laps: [], phase: 0 };
  function alarm(text: string) {
    L(text);
    beep(s);
    notify(text);
  }
  function finish(auto = false) {
    const at = Date.now(),
      length = auto ? limit : t.spent + (t.since ? at - t.since : 0),
      seconds = Math.floor(length / 1000),
      phase =
        t.mode === 2 && auto && t.phase < t.cycles * 2 - 2 ? t.phase + 1 : 0,
      next = { ...t, ...reset, phase },
      entry: Entry = {
        id: "session" + t.started,
        at: auto ? t.since + limit - t.spent : at,
        day: t.d,
        a: t.a,
        kind:
          (watch ? "زمان‌سنج" : auto ? "پایان تمرکز" : "پایان دستی") +
          " " +
          t.note,
        delta: 0,
        before: 0,
        seconds,
        started: t.started,
        paused: Math.max(0, Math.floor((at - t.started - length) / 1000)),
      };
    if (!rest && seconds && t.started && !c.logs.some((e) => e.id === entry.id))
      change([...c.logs, entry], [], { timer: next });
    else timer(next);
    if (auto)
      alarm(
        phase
          ? phase % 2
            ? "پایان تمرکز؛ برای استراحت شروع را بزنید."
            : "پایان استراحت؛ آماده تمرکز بعدی شوید."
          : "زمان به پایان رسید",
      );
  }
  useEffect(() => {
    W(Date.now());
    const id = setInterval(() => W(Date.now()), active || t.since ? 400 : 3000);
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => {
      clearInterval(id);
      window.removeEventListener("pointerdown", unlock);
    };
  }, [active, t.since]);
  useEffect(() => {
    F(false);
    G(false);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") F(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [page]);
  useEffect(() => {
    if (!active || !full || !navigator.wakeLock) return;
    let wake: WakeLockSentinel | undefined,
      dead = false;
    navigator.wakeLock
      .request("screen")
      .then((w) => {
        if (dead) w.release();
        else wake = w;
      })
      .catch(() => {});
    return () => {
      dead = true;
      wake?.release();
    };
  }, [active, full]);
  useEffect(() => {
    if (!now) return;
    if (ended && handled.current !== t.started) {
      handled.current = t.started;
      finish(true);
    }
    if (snooze && now >= snooze) {
      Z(0);
      alarm("یادآوری پایان زمان");
    }
    const time = new Date(now).toTimeString().slice(0, 5);
    if (last.current === time) return;
    last.current = time;
    const [x, y] = s.quiet;
    if (x < y ? time >= x && time < y : time >= x || time < y) return;
    const reminders = s.reminders.filter(
      (r) => r.on && r.time === time && r.days.includes((today() + 5) % 7),
    );
    if (reminders.length) alarm(reminders.map((r) => r.text).join(" · "));
  }, [now]);
  const v = active ? calculate(c).rows[d - c.start].cells[k].v : 0,
    session = c.logs.filter(
      (e) =>
        e.at >= q.start && e.a === q.a && e.day === d && e.kind === "ذکرشمار",
    ),
    count = session.reduce((x, e) => x + e.delta, 0);
  function tap(n: number) {
    if (!q.start || q.d !== d) return;
    if (n + count < 0 || n + v < 0) return;
    add(k, n);
    if (
      n > 0 &&
      ((count < q.goal && count + n >= q.goal) ||
        (q.multiple > 0 &&
          Math.floor((count + n) / q.multiple) >
            Math.floor(count / q.multiple)))
    ) {
      beep(s);
      flash(
        count + n >= q.goal
          ? "هدف جلسه انجام شد"
          : "به " + fa(count + n) + " رسیدید",
      );
    } else if (s.click) beep(s, true);
    else if (s.vibrate) navigator.vibrate?.(12);
  }
  useEffect(() => {
    if (counter && (!q.start || q.d !== d))
      counterSet({ start: Date.now(), d });
  }, [counter, d]);
  useLayoutEffect(() => {
    if (!counter) return;
    function key(e: KeyboardEvent) {
      if (
        e.code === "Space" &&
        !e.repeat &&
        !document.querySelector("dialog") &&
        !["INPUT", "SELECT", "TEXTAREA"].includes(
          (e.target as HTMLElement).tagName,
        )
      ) {
        e.preventDefault();
        flushSync(() => tap(q.step));
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const cfg = (label: string, v: number, fn: (n: number) => void, min = 1) => (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max="1000000"
        value={v || ""}
        onChange={(e) =>
          fn(Math.max(0, Math.min(1000000, Math.floor(+e.target.value))))
        }
      />
    </label>
  );
  return (
    <>
      {active && (
        <section className={"panel center focus " + (full ? "full" : "")}>
          <div className="between">
            <b>{fmt(!counter && t.started ? t.d : d)}</b>
            <button aria-label="تمرکز" onClick={() => F(!full)}>
              {full ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
          {!counter && !full && (
            <div className="line">
              {["شمارش معکوس", "زمان‌سنج", "جلسات تمرکز"].map((v, i) => (
                <button
                  disabled={!!t.started}
                  key={v}
                  className={t.mode === i ? "primary" : ""}
                  onClick={() => timer({ mode: i, phase: 0 })}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
          <select
            disabled={!counter && !!t.started}
            value={id}
            onChange={(e) =>
              counter
                ? counterSet({ a: e.target.value, start: Date.now() })
                : timer({ a: e.target.value })
            }
          >
            {A.map((a) => (
              <option value={a.id} key={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <h2>{rest && !counter ? "استراحت" : a.description}</h2>
          {counter ? (
            <>
              <button
                className="tap"
                disabled={!q.step || !q.goal}
                onClick={() => tap(q.step)}
              >
                <Ring p={ratio(count, q.goal)}>
                  <strong key={count}>{fa(count)}</strong>از {fa(q.goal)} · لمس
                  کنید
                </Ring>
              </button>
              <p>
                باقی‌مانده {fa(Math.max(0, q.goal - count))} · زمان جلسه{" "}
                {duration(Math.max(0, now - q.start) / 1000)}
              </p>
              <div className="line">
                <button disabled={!count} onClick={() => tap(-1)}>
                  <Minus />
                  یک واحد
                </button>
                <button
                  disabled={!session.length}
                  onClick={() => tap(-session[session.length - 1].delta)}
                >
                  برگردان
                </button>
                <button onClick={() => counterSet({ start: Date.now() })}>
                  جلسه جدید
                </button>
              </div>
              {!full && (
                <>
                  <div className="line">
                    {[33, 100, 500, 1000].map((n) => (
                      <button
                        key={n}
                        className={q.goal === n ? "primary" : ""}
                        onClick={() => counterSet({ goal: n })}
                      >
                        {fa(n)}
                      </button>
                    ))}
                  </div>
                  <div className="line">
                    {cfg("هدف", q.goal, (goal) => counterSet({ goal }))}
                    {cfg("گام", q.step, (step) => counterSet({ step }))}
                    {cfg(
                      "هشدار مضرب",
                      q.multiple,
                      (multiple) => counterSet({ multiple }),
                      0,
                    )}
                  </div>
                  <button onClick={custom}>
                    <Plus />
                    ذکر شخصی
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              {t.mode === 2 && (
                <p>
                  چرخه {fa(Math.floor(t.phase / 2) + 1)} از {fa(t.cycles)}
                </p>
              )}
              <Ring
                p={watch ? ((seconds % 60) / 60) * 100 : ratio(elapsed, limit)}
              >
                <strong dir="ltr">{duration(seconds)}</strong>
                {t.since ? "در حال اجرا" : t.started ? "متوقف" : "آماده شروع"}
              </Ring>
              <div className="line">
                <button
                  className="primary"
                  disabled={!watch && (!limit || !t.cycles)}
                  onClick={() => {
                    unlock();
                    const at = Date.now();
                    W(at);
                    timer(
                      t.since
                        ? { spent: t.spent + at - t.since, since: 0 }
                        : {
                            since: at,
                            started: t.started || at,
                            d: t.started ? t.d : d,
                          },
                    );
                  }}
                >
                  {t.since ? <Pause /> : <Play />}
                  {t.since ? "توقف" : t.started ? "ادامه" : "شروع"}
                </button>
                {watch && (
                  <button
                    disabled={!t.since}
                    onClick={() => timer({ laps: [...t.laps, seconds] })}
                  >
                    ثبت دور
                  </button>
                )}
                <button
                  disabled={!t.started || elapsed < 1000}
                  onClick={() => finish()}
                >
                  <Check />
                  پایان و ثبت
                </button>
                <button
                  aria-label="بازنشانی"
                  disabled={!t.started}
                  onClick={() => {
                    if (confirm("زمان جلسه بدون ذخیره پاک شود؟")) timer(reset);
                  }}
                >
                  <RotateCcw />
                </button>
              </div>
              {t.laps.map((v, i) => (
                <p key={i}>
                  دور {fa(i + 1)} · {duration(v - (t.laps[i - 1] || 0))}
                </p>
              ))}
              {!t.started && !full && !watch && (
                <>
                  <div className="line">
                    {[1, 3, 5, 10, 15, 20, 30, 45, 60].map((v) => (
                      <button
                        key={v}
                        className={t.minutes === v ? "primary" : ""}
                        onClick={() => timer({ minutes: v })}
                      >
                        {fa(v)}
                      </button>
                    ))}
                  </div>
                  <div className="line">
                    {cfg("زمان (دقیقه)", t.minutes, (minutes) =>
                      timer({ minutes }),
                    )}
                    {t.mode === 2 && (
                      <>
                        {cfg("استراحت", t.rest, (rest) => timer({ rest }))}
                        {cfg("چرخه‌ها", t.cycles, (cycles) =>
                          timer({ cycles }),
                        )}
                      </>
                    )}
                  </div>
                </>
              )}
              {!full && (
                <input
                  placeholder="توضیحات جلسه"
                  value={t.note}
                  onChange={(e) => timer({ note: e.target.value })}
                />
              )}
            </>
          )}
          {!full && (
            <button onClick={() => G(true)}>تنظیم صدا و یادآوری</button>
          )}
        </section>
      )}
      {page === 4 && (
        <section className="panel">
          <h2>جلسات عبادت</h2>
          {!c.logs.some((e) => e.seconds) ? (
            <Empty>هنوز زمانی ثبت نکرده‌اید.</Empty>
          ) : (
            c.logs
              .filter((e) => e.seconds)
              .reverse()
              .map((e) => (
                <p key={e.id}>
                  {fmt(e.day)} · {A.find((a) => a.id === e.a)?.name} · {e.kind}{" "}
                  · {duration(e.seconds!)} · {clock(e.at)}
                </p>
              ))
          )}
        </section>
      )}
      {config && (
        <Modal title="صدا و اعلان" close={() => G(false)}>
          <Reminders {...{ s, patch, flash }} />
        </Modal>
      )}
      {alert && (
        <Modal
          title={alert}
          close={() => {
            stop();
            L("");
          }}
        >
          <div className="line">
            <button
              className="primary"
              onClick={() => {
                stop();
                L("");
              }}
            >
              توقف زنگ
            </button>
            {[1, 3, 5].map((v) => (
              <button
                key={v}
                onClick={() => {
                  stop();
                  L("");
                  Z(Date.now() + v * 60000);
                }}
              >
                تعویق {fa(v)} دقیقه
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
