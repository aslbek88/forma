import React, { useId, useLayoutEffect, useRef, useState } from "react";
import "./erp-demo.css";

// Integer gram/item quantities and costs in UZS. Fixtures never leave this page.
const MATERIALS = [
  { name: "Вафельная основа", unit: "кг", scale: 1000, perBox: 288, stock: 38016, rate: 20000 },
  { name: "Кремовая начинка", unit: "кг", scale: 1000, perBox: 672, stock: 67200, rate: 37500 },
  { name: "Обёртка", unit: "шт.", scale: 1, perBox: 24, stock: 3360, rate: 75 },
  { name: "Короб", unit: "шт.", scale: 1, perBox: 1, stock: 150, rate: 1600 },
];
const PIECES_PER_BOX = 24;
const MAX_ORDER = 9999;
const numberFmt = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 });
const fmt = (n) => numberFmt.format(n);
const qty = (raw, mat) => fmt(raw / mat.scale) + " " + mat.unit;
const money = (n) => fmt(n) + " сум";
const capacity = Math.min(...MATERIALS.map(m => Math.floor(m.stock / m.perBox)));

export function calculateBatch(raw) {
  const text = String(raw ?? "").trim();
  if (!/^\d{1,4}$/.test(text)) return null;
  const boxes = Number(text);
  if (!Number.isInteger(boxes) || boxes < 1 || boxes > MAX_ORDER) return null;
  const rows = MATERIALS.map(m => {
    const needed = m.perBox * boxes;
    return { ...m, needed, cost: needed * m.rate / m.scale, remaining: m.stock - needed };
  });
  const total = rows.reduce((sum, row) => sum + row.cost, 0);
  return { boxes, pieces: boxes * PIECES_PER_BOX, rows, total, unitCost: total / boxes,
    shortages: rows.filter(row => row.remaining < 0), capacity };
}

export default function ErpDemo() {
  const uid = useId();
  const [raw, setRaw] = useState("80");
  const [reserved, setReserved] = useState(false);
  const actionRef = useRef(null);
  const pendingFocus = useRef(false);
  // Buttons can disappear after applying a decision. Keep keyboard focus in the workflow.
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    actionRef.current?.focus();
  }, [raw, reserved]);
  const applyAction = (update) => {
    pendingFocus.current = true;
    update();
  };
  const boxId = uid + "-boxes", hintId = uid + "-hint";
  const batch = calculateBatch(raw);
  const shortage = batch?.shortages[0];
  const state = !batch ? "invalid" : reserved ? "booked" : shortage ? "short" : "ready";
  const setBoxes = n => { setReserved(false); setRaw(String(n)); };
  const rows = batch?.rows ?? MATERIALS;
  const heading = { invalid: "Укажите объём партии", ready: "Материалов хватает", short: "Резерв недоступен", booked: "Материалы в резерве" }[state];
  const summary = !batch ? "Введите целое число от 1 до 9 999 коробов."
    : reserved ? "Резерв проведён в демо. Последняя колонка показывает свободный остаток."
    : shortage ? batch.shortages.map(m => m.name + ": не хватает " + qty(-m.remaining, m) + ".").join(" ")
    : "Всю партию можно обеспечить со склада без закупки.";
  return (
    <section className="ferp" aria-labelledby={uid+"-title"}>
      <div className="ferp-mast"><span className="ferp-product">Цех <span>/</span> Планирование</span><span className="ferp-lab">Демо ERP</span></div>
      <div className="ferp-intro">
        <div><p className="ferp-kicker">Производственный заказ</p><h2 id={uid+"-title"} className="ferp-title">Расчёт партии</h2><p className="ferp-desc">Хватит ли материалов, чтобы выпустить заказ? Измените объём и проверьте склад до запуска смены.</p></div>
        <div className="ferp-recipe"><span>Спецификация</span><strong>Вафли с кремом</strong><small>24 упаковки × 40 г в коробе</small></div>
      </div>
      <div className="ferp-sizing">
        <div className="ferp-control"><label htmlFor={boxId}>Объём партии</label>
          <div className="ferp-inputwrap"><input id={boxId} type="number" inputMode="numeric" min="1" max={MAX_ORDER} step="1" value={raw} disabled={reserved} aria-invalid={!batch} aria-describedby={hintId} onChange={e=>setBoxes(e.target.value)}/><span>коробов</span></div>
          <span id={hintId} className="ferp-hint">{!batch ? "От 1 до 9 999, без дробей" : "Доступно по запасам: " + fmt(capacity)}</span>
        </div>
        <dl className="ferp-metrics">
          <div><dt>К выпуску</dt><dd>{batch ? fmt(batch.pieces) : "—"} <small>уп.</small></dd></div>
          <div><dt>Материалы на заказ</dt><dd>{batch ? fmt(batch.total) : "—"} <small>сум</small></dd></div>
        </dl>
      </div>
      <div className="ferp-materials">
        <div className="ferp-sectionhead"><h3>Потребность в материалах</h3><span>Склад производства</span></div>
        <table aria-label="Расчёт потребности и свободного остатка"><thead><tr><th scope="col">Материал</th><th scope="col">На складе</th><th scope="col">Нужно</th><th scope="col">{reserved ? "Свободно" : "Баланс"}</th></tr></thead>
          <tbody>{rows.map(m=><tr key={m.name}><th scope="row">{m.name}<small>{money(m.rate)} / {m.unit}</small></th><td>{qty(m.stock,m)}</td><td>{batch ? qty(m.needed,m) : "—"}</td><td className={m.remaining < 0 ? "ferp-deficit" : ""}>{batch ? (m.remaining < 0 ? "−" : "") + qty(Math.abs(m.remaining),m) : "—"}</td></tr>)}</tbody>
        </table>
        <div className="ferp-unit"><span>Материалы на короб</span><strong>{batch ? money(batch.unitCost) : "—"}</strong></div>
      </div>
      <div className={"ferp-decision ferp-"+state}>
        <div role="status" aria-live="polite" aria-atomic="true"><strong>{heading}</strong><p>{summary}</p></div>
        <div className="ferp-actions">{reserved ?
          <button type="button" className="ferp-btn" ref={actionRef} onClick={()=>applyAction(()=>setReserved(false))}>Снять резерв</button> :
          <>{state === "short" && <button type="button" className="ferp-btn" ref={actionRef} onClick={()=>applyAction(()=>setBoxes(capacity))}>Уменьшить до {capacity}</button>}
          {state !== "short" && <button type="button" className="ferp-btn" ref={actionRef} disabled={!batch} onClick={()=>{if(batch && !batch.shortages.length)applyAction(()=>setReserved(true));}}>Зарезервировать</button>}</>}
        </div>
      </div>
      <div className="ferp-foot"><span>Учебные остатки и цены. Без затрат на труд и оборудование.</span>
        {(!reserved && state !== "short") && <button type="button" onClick={()=>applyAction(()=>setBoxes(120))}>Проверить дефицит <span aria-hidden="true">↗</span></button>}
      </div>
    </section>
  );
}
