"use client";

import dynamic from "next/dynamic";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, CircleHelp, Crosshair,
  Clover, Mouse, RotateCcw, Sparkles, Star, X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  finishes, shapes, nicknameLimit, wishLimit, type Finish, type Ornament, type OrnamentShape, type Position,
} from "@/lib/ornaments";
import type { SceneAction, TreeTopper } from "./tree-scene";

const TreeScene = dynamic(() => import("./tree-scene"), { ssr: false });
const topperPreference = "edelweiss-tree-topper";

function countLabel(count: number) {
  const end = count % 10;
  if (count % 100 >= 11 && count % 100 <= 14) return "украшений";
  if (end === 1) return "украшение";
  return end >= 2 && end <= 4 ? "украшения" : "украшений";
}

function OrnamentMark({ color, shape, className = "" }: { color: Finish; shape: OrnamentShape; className?: string }) {
  return <span aria-hidden="true" className={`bauble bauble-${color} bauble-${shape} ${className}`} />;
}

export default function TreeExperience() {
  const [ornaments, setOrnaments] = useState<Ornament[]>([]);
  const [connection, setConnection] = useState<"loading" | "ready" | "error">("loading");
  const [ready, setReady] = useState<boolean | null>(null);
  const [action, setAction] = useState<SceneAction | null>(null);
  const [placing, setPlacing] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [topper, setTopper] = useState<TreeTopper>("clover");
  const [color, setColor] = useState<Finish>("green");
  const [shape, setShape] = useState<OrnamentShape>("clover");
  const [nickname, setNickname] = useState("");
  const [wish, setWish] = useState("");
  const [active, setActive] = useState<Ornament | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const stage = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const saveAttempt = useRef<{ id: string; signature: string } | null>(null);
  const requestOrder = useRef(0);

  useEffect(() => {
    try {
      if (localStorage.getItem(topperPreference) === "star") setTopper("star");
    } catch { /* The preference is optional when storage is disabled. */ }
  }, []);

  function chooseTopper(choice: TreeTopper) {
    setTopper(choice);
    try {
      localStorage.setItem(topperPreference, choice);
    } catch { /* The new topper still applies for this visit. */ }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      const order = ++requestOrder.current;
      try {
        const response = await fetch("/api/ornaments", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("refresh failed");
        const result: { ornaments: Ornament[] } = await response.json();
        if (order !== requestOrder.current || controller.signal.aborted) return;
        setOrnaments(result.ornaments);
        setConnection("ready");
      } catch {
        if (order === requestOrder.current && !controller.signal.aborted) setConnection("error");
      }
    }

    function refreshVisible() {
      if (document.visibilityState === "visible") void refresh();
    }
    void refresh();
    const timer = window.setInterval(refreshVisible, 6000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, []);

  useEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal();
  }, [active]);

  const pick = useCallback((point: Position) => {
    setPosition(point);
    setPlacing(false);
    setNotice("");
    setError("");
  }, []);

  const read = useCallback((ornament: Ornament) => {
    setActive(ornament);
    setAction({ type: "focus", position: ornament });
  }, []);

  function startPicking() {
    setPlacing(true);
    setError("");
    setNotice("");
    stage.current?.scrollIntoView({ block: "nearest", behavior: "auto" });
  }

  function suggest() {
    if (ready === false) {
      pick({ x: (Math.random() - 0.5) * 1.15, y: 1.55 + Math.random() * 1.1, z: 1.37 });
      return;
    }
    setAction({ type: "suggest" });
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!position) {
      startPicking();
      return;
    }
    if (!nickname.trim()) {
      setError("Впиши ник, чтобы подписать украшение.");
      form.current?.querySelector("input")?.focus();
      return;
    }

    const input = { ...position, color, shape, nickname: nickname.trim(), wish: wish.trim() };
    const signature = JSON.stringify(input);
    if (saveAttempt.current?.signature !== signature) {
      saveAttempt.current = { id: crypto.randomUUID(), signature };
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/ornaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, id: saveAttempt.current.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);

      const ornament = result.ornament as Ornament;
      ++requestOrder.current;
      setOrnaments((items) => [ornament, ...items.filter(({ id }) => id !== ornament.id)]);
      setConnection("ready");
      setPosition((current) => current === position ? null : current);
      setNickname("");
      setWish("");
      setPlacing(false);
      saveAttempt.current = null;
      setNotice("Украшение на ёлке. Теперь его видят все!");
    } catch (failure) {
      setError(failure instanceof Error && failure.message.startsWith("Украшение")
        ? failure.message : "Не удалось повесить украшение. Попробуй ещё раз.");
    } finally {
      setSaving(false);
    }
  }


  const draft = position ? { ...position, color, shape } : null;

  return (
    <div className="shell">
      <header className="topbar">
        <a className="logo" href="/" aria-label="EDELWEISS, главная">
          <img className="brand-mark" src="/clover-mark.svg" width={28} height={28} alt="" />
          <span className="wordmark">Edelweiss</span>
        </a>
        <span className="top-divider" />
        <span className="top-label">Новый год</span>
        <button type="button" className="help-button" aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)}>
          <CircleHelp size={17} aria-hidden="true" /><span>Как это работает</span>
        </button>
        {showHelp && <aside className="help-popover">
          <button type="button" className="icon-button popover-close" aria-label="Закрыть подсказку" onClick={() => setShowHelp(false)}><X size={17} /></button>
          <strong>Наряжаем ёлку вместе</strong>
          <p>Потяни ёлку, чтобы повернуть её. Нажми на ветку, выбери форму и цвет, затем подпиши украшение. Нажми на чужую игрушку, чтобы прочитать пожелание.</p>
        </aside>}
      </header>

      <main className="experience">
        <section ref={stage} className={`stage ${placing ? "stage-picking" : ""}`} aria-labelledby="tree-title">
          <div className="stage-sky" aria-hidden="true" />
          <div className="stage-intro">
            <h1 id="tree-title">Edelweiss</h1>
            <p>Оставь пожелание на общей ёлке.</p>
            <a className="stage-link" href="#decorate"><ArrowDown size={16} aria-hidden="true" /> Выбрать украшение</a>
          </div>

          <div className="viewport">
            <div className="floor-light" aria-hidden="true" />
            <TreeScene ornaments={ornaments} draft={draft} topper={topper} selected={active?.id ?? null}
              action={action} placing={placing} onPick={pick} onRead={read} onReady={setReady} />
            {ready === null && <span className="canvas-message" role="status">Загружаем ёлку…</span>}
            {ready === false && <div className="canvas-message canvas-fallback">
              <Sparkles size={32} /><p>3D недоступно в этом браузере.</p>
              <button type="button" className="text-button" onClick={suggest}>Выбрать место для украшения</button>
            </div>}
          </div>

          <div className="scene-meta">
            <span className="scene-status">
              {placing ? <Crosshair size={16} /> : position ? <Check size={16} /> : <Mouse size={16} />}
              {placing ? "Нажми на ветку" : position ? "Ветка выбрана" : "Потяни, чтобы повернуть"}
            </span>
            <div className="topper-options" role="group" aria-labelledby="topper-label">
              <span id="topper-label">Верхушка</span>
              <button type="button" aria-pressed={topper === "clover"} onClick={() => chooseTopper("clover")}>
                <Clover size={14} aria-hidden="true" /> Клевер
              </button>
              <button type="button" aria-pressed={topper === "star"} onClick={() => chooseTopper("star")}>
                <Star size={14} aria-hidden="true" /> Звезда
              </button>
            </div>
            <div className="scene-controls" role="group" aria-label="Поворот ёлки">
              <button type="button" className="icon-button" disabled={!ready} aria-label="Повернуть влево" onClick={() => setAction({ type: "turn", direction: -1 })}><ArrowLeft size={17} /></button>
              <button type="button" className="icon-button" disabled={!ready} aria-label="Повернуть вправо" onClick={() => setAction({ type: "turn", direction: 1 })}><ArrowRight size={17} /></button>
              <button type="button" className="icon-button" disabled={!ready} aria-label="Исходный ракурс" onClick={() => setAction({ type: "reset" })}><RotateCcw size={15} /></button>
            </div>
          </div>
        </section>

        <aside className="sidebar" id="decorate">
          <form ref={form} onSubmit={publish} className="decorate" noValidate>
            <div className="form-heading">
              <OrnamentMark color={color} shape={shape} className="heading-bauble" />
              <h2>Твоё украшение</h2>
            </div>
            <p className="form-intro">Найди ветку для своего пожелания.</p>

            <div className={`branch-status ${position ? "branch-selected" : ""}`}>
              {position ? <Check size={16} /> : <Crosshair size={16} />}
              <span>{position ? "Ветка выбрана" : "Выбери ветку на ёлке"}</span>
              <button type="button" className="text-button" disabled={ready === null || saving} onClick={suggest}>
                {position ? "Другая" : "Предложить"}
              </button>
            </div>

            <fieldset disabled={saving} className="finishes">
              <legend>Форма</legend>
              <div className="shape-options">
                {(Object.keys(shapes) as OrnamentShape[]).map((value) => (
                  <label className="shape-option" key={value}>
                    <input type="radio" name="shape" value={value} checked={value === shape} onChange={() => setShape(value)} />
                    <OrnamentMark color="chrome" shape={value} />
                    <span>{shapes[value]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset disabled={saving} className="finishes">
              <legend>Цвет</legend>
              <div className="swatches">
                {Object.entries(finishes).map(([key, label]) => {
                  const value = key as Finish;
                  return <label className="swatch" key={key} title={label}>
                    <input type="radio" name="color" value={value} checked={value === color} onChange={() => setColor(value)} />
                    <OrnamentMark color={value} shape={shape} /><span className="sr-only">{label}</span>
                  </label>;
                })}
                <span className="finish-label" aria-hidden="true">{finishes[color]}</span>
              </div>
            </fieldset>

            <label className="field">
              <span>Твой ник</span>
              <input autoComplete="nickname" value={nickname} disabled={saving} placeholder="Как тебя подписать?" maxLength={nicknameLimit}
                onChange={(event) => setNickname(event.target.value)} />
            </label>
            <label className="field wish-field">
              <span>Пожелание <small>по желанию</small></span>
              <textarea rows={2} placeholder="Пусть в новом году…" value={wish} maxLength={wishLimit} disabled={saving}
                onChange={(event) => setWish(event.target.value)} />
            </label>
            <button type="submit" className="primary-button" disabled={saving || ready === null} onClick={ready === false && !position ? (event) => { event.preventDefault(); suggest(); } : undefined}>
              <Sparkles size={17} aria-hidden="true" /> {saving ? "Вешаем…" : "Повесить на ёлку"}
            </button>
            {notice && <p className="feedback success" role="status"><Check size={15} />{notice}</p>}
            {error && <p className="feedback error" role="alert">{error}</p>}
          </form>

          <section className="wishes" aria-labelledby="wishes-title">
            <div className="wishes-heading">
              <h2 id="wishes-title">На ёлке</h2>
              {connection !== "loading" && <span className="wishes-count"><i />{ornaments.length} {countLabel(ornaments.length)}</span>}
            </div>
            {connection === "loading" && <p className="list-message">Загружаем украшения…</p>}
            {connection === "error" && <p className="list-message" role="status">Связь с ёлкой прервалась. Скоро попробуем снова.</p>}
            {connection === "ready" && !ornaments.length && <p className="list-message">Повесь первое украшение с пожеланием.</p>}
            {ornaments.length > 0 && <ul className="wish-list">
              {ornaments.map((ornament) => <li key={ornament.id}>
                <button type="button" onClick={() => read(ornament)}>
                  <OrnamentMark color={ornament.color} shape={ornament.shape} /><span>{ornament.nickname}</span><ChevronRight size={17} aria-hidden="true" />
                </button>
              </li>)}
            </ul>}
          </section>
        </aside>
      </main>

      <footer className="footer">
        <a href="https://t.me/edelweisskf" target="_blank" rel="noopener noreferrer">
          EDELWEISS в Telegram <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <a href="https://t.me/dessssperate" target="_blank" rel="noopener noreferrer">
          Разработчик <span>@dessssperate</span> <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </footer>

      <dialog ref={dialog} className="wish-dialog" aria-labelledby="wish-author" onClose={() => setActive(null)}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        {active && <article>
          <button type="button" className="icon-button popover-close" aria-label="Закрыть пожелание" onClick={() => dialog.current?.close()}><X size={19} /></button>
          <OrnamentMark color={active.color} shape={active.shape} className="dialog-bauble" />
          <h2 id="wish-author">{active.nickname}</h2>
          {active.wish && <p>{active.wish}</p>}
        </article>}
      </dialog>
    </div>
  );
}
