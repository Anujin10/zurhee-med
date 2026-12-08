import { useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import { predict } from "../api.js";
import { bmi, store } from "../lib.js";

const EMPTY = { age: "", gender: "", height: "", weight: "", ap_hi: "", ap_lo: "",
  cholesterol: null, gluc: null, smoke: null, alco: null, active: null, bp_skip: false };
const SAMPLE = { age: "52", gender: "male", height: "176", weight: "92", ap_hi: "146", ap_lo: "92",
  cholesterol: 2, gluc: 1, smoke: true, alco: false, active: false };

const STEPS = [
  { t: "Та хэн бэ?", d: "Үндсэн мэдээлэл" },
  { t: "Цусны даралт", d: "Сүүлийн хэмжилт" },
  { t: "Шинжилгээ", d: "Холестерин, глюкоз" },
  { t: "Амьдралын хэв маяг", d: "Тамхи, архи, хөдөлгөөн" },
];
const LEVELS = [
  { v: 1, t: "Хэвийн", c: "l1" },
  { v: 2, t: "Хэвийнээс дээш", c: "l2" },
  { v: 3, t: "Маш өндөр", c: "l3" },
  { v: 0, t: "Мэдэхгүй", c: "l0" },
];

function Seg({ value, onChange, options, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={String(o.v)} role="radio" aria-checked={value === o.v}
          className={value === o.v ? "on" : ""} onClick={() => onChange(o.v)}>{o.t}</button>
      ))}
    </div>
  );
}

function NumberField({ label, unit, value, onChange, min, max, step = 1, placeholder, error, hint, big, onHelp, helpLabel, disabled }) {
  const n = Number(value);
  const bump = (d) => {
    const base = value === "" ? Number(placeholder) || min : n;
    onChange(String(Math.min(max, Math.max(min, Math.round((base + d) * 10) / 10))));
  };
  return (
    <div className={`field ${error ? "bad" : ""}`}>
      <div className="f-label">
        <label htmlFor={`f-${label}`}>{label}</label>
        {onHelp && <button type="button" className="linkbtn" onClick={onHelp}><Icon name="help" size={14} /> {helpLabel || "Тайлбар"}</button>}
      </div>
      <div className={`stepper-input ${big ? "big" : ""}`}>
        <button type="button" onClick={() => bump(-step)} aria-label={`${label} багасгах`}><Icon name="minus" size={16} /></button>
        <input id={`f-${label}`} type="number" disabled={disabled} inputMode="decimal" value={value} placeholder={placeholder}
          min={min} max={max} onChange={(e) => onChange(e.target.value)} />
        <span className="unit">{unit}</span>
        <button type="button" onClick={() => bump(step)} aria-label={`${label} нэмэгдүүлэх`}><Icon name="plus" size={16} /></button>
      </div>
      {error ? <span className="f-err">{error}</span> : hint && <span className="f-hint">{hint}</span>}
    </div>
  );
}

function Choice({ icon, title, desc, value, onChange, error, onHelp }) {
  return (
    <div className={`choice ${error ? "bad" : ""}`}>
      <div className="c-head"><Icon name={icon} size={20} /><div><b>{title}</b><p>{error || desc}</p>{onHelp && <button type="button" className="linkbtn" onClick={onHelp}><Icon name="help" size={14} /> Яаж хариулах вэ?</button>}</div></div>
      <Seg label={title} value={value} onChange={onChange} options={[{ v: true, t: "Тийм" }, { v: false, t: "Үгүй" }]} />
    </div>
  );
}

function validate(step, f) {
  const e = {}; const n = (k) => Number(f[k]);
  if (step === 0) {
    if (!f.gender) e.gender = "Хүйсээ сонгоно уу";
    if (!(n("age") >= 18 && n("age") <= 100)) e.age = "18–100 хооронд бичнэ үү";
    if (!(n("height") >= 120 && n("height") <= 220)) e.height = "120–220 см хооронд";
    if (!(n("weight") >= 30 && n("weight") <= 250)) e.weight = "30–250 кг хооронд";
  }
  if (step === 1 && !f.bp_skip) {
    if (!(n("ap_hi") >= 70 && n("ap_hi") <= 250)) e.ap_hi = "70–250 хооронд";
    if (!(n("ap_lo") >= 40 && n("ap_lo") <= 150)) e.ap_lo = "40–150 хооронд";
    if (!e.ap_hi && !e.ap_lo && n("ap_hi") <= n("ap_lo")) e.ap_hi = "Дээд даралт доод даралтаас их байх ёстой";
  }
  if (step === 2) {
    if (f.cholesterol === null) e.cholesterol = "Сонгоно уу (мэдэхгүй бол «Мэдэхгүй»)";
    if (f.gluc === null) e.gluc = "Сонгоно уу (мэдэхгүй бол «Мэдэхгүй»)";
  }
  if (step === 3) ["smoke", "alco", "active"].forEach((k) => { if (f[k] === null) e[k] = "Сонгоно уу"; });
  return e;
}

function bpChip(hi, lo) {
  if (!(hi > 0 && lo > 0)) return null;
  if (hi >= 180 || lo >= 120) return { c: "high", t: "Маш өндөр" };
  if (hi >= 140 || lo >= 90) return { c: "high", t: "ДЭМБ-ын босгоос дээш" };
  if (hi >= 130 || lo >= 85) return { c: "watch", t: "Босгод ойр" };
  return { c: "ok", t: "Хэвийн хүрээнд" };
}

export default function Check({ onResult, openHelp }) {
  const draft = store.get("zm_draft");
  const [step, setStep] = useState(draft?.step ?? 0);
  const [f, setF] = useState(draft?.f ?? EMPTY);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { store.set("zm_draft", { f, step }); }, [f, step]);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const errors = useMemo(() => validate(step, f), [step, f]);
  const show = touched ? errors : {};
  const b = bmi(Number(f.height), Number(f.weight));
  const bmiOk = b > 8 && b < 70;
  const chip = bpChip(Number(f.ap_hi), Number(f.ap_lo));

  async function next() {
    setTouched(true);
    if (Object.keys(errors).length) return;
    if (step < 3) { setStep(step + 1); setTouched(false); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setBusy(true); setError("");
    const assumed = [f.cholesterol === 0 && "cholesterol", f.gluc === 0 && "gluc"].filter(Boolean);
    const payload = {
      age: Number(f.age), gender: f.gender, height: Number(f.height), weight: Number(f.weight),
      ap_hi: f.bp_skip ? null : Number(f.ap_hi), ap_lo: f.bp_skip ? null : Number(f.ap_lo), cholesterol: f.cholesterol || 1, gluc: f.gluc || 1,
      smoke: f.smoke, alco: f.alco, active: f.active,
    };
    try {
      const data = await predict(payload);
      store.del("zm_draft");
      onResult({ input: payload, data, assumed });
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const back = () => { setStep(step - 1); setTouched(false); window.scrollTo({ top: 0 }); };
  const onKey = (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); next(); } };

  return (
    <div className="narrow">
      <header className="page-head">
        <span className="eyebrow">Эрсдэл шалгах · ойролцоогоор 2 минут</span>
        <h1 className="h1">{STEPS[step].t}</h1>
        <p className="muted">Алхам {step + 1} / 4 · {STEPS[step].d}. Нэвтрэх шаардлагагүй.</p>
      </header>
      <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step + 1}>
        {STEPS.map((s, i) => <i key={s.t} className={i < step ? "done" : i === step ? "now" : ""} />)}
      </div>

      <section className="card form" onKeyDown={onKey}>
        {step === 0 && (
          <div className="grid2">
            <button type="button" className="helpcard full" onClick={() => openHelp("body")}>
              <span className="hc-ic"><Icon name="help" size={22} /></span>
              <span><b>Өндөр, жинг яаж хэмжих вэ?</b><small>Багаж байхгүй бол юу хийх вэ</small></span>
              <Icon name="arrow" size={18} />
            </button>
            <div className={`field full ${show.gender ? "bad" : ""}`}>
              <span className="f-label">Хүйс</span>
              <Seg label="Хүйс" value={f.gender} onChange={(v) => set("gender", v)} options={[{ v: "female", t: "Эмэгтэй" }, { v: "male", t: "Эрэгтэй" }]} />
              {show.gender && <span className="f-err">{show.gender}</span>}
            </div>
            <NumberField label="Нас" unit="жил" value={f.age} onChange={(v) => set("age", v)} min={18} max={100} placeholder="45" error={show.age} />
            <NumberField label="Өндөр" unit="см" value={f.height} onChange={(v) => set("height", v)} min={120} max={220} placeholder="170" error={show.height} />
            <NumberField label="Жин" unit="кг" value={f.weight} onChange={(v) => set("weight", v)} min={30} max={250} placeholder="70" error={show.weight} />
            {bmiOk && (
              <button type="button" className="bmi-live" onClick={() => openHelp("bmi")}>
                <span>Биеийн жингийн индекс</span><b>{b.toFixed(1)}</b>
                <small>{b < 18.5 ? "Хэвийнээс бага" : b < 25 ? "Хэвийн хүрээ" : b < 30 ? "Илүүдэл жин" : "Таргалалтын хүрээ"}</small>
                <Icon name="help" size={16} />
              </button>
            )}
            <button type="button" className="linkbtn full sample" onClick={() => setF(SAMPLE)}><Icon name="wand" size={14} /> Жишээ утгаар бөглөж үзэх</button>
          </div>
        )}

        {step === 1 && (
          <>
            <button type="button" className="helpcard" onClick={() => openHelp("bp")}>
              <span className="hc-ic"><Icon name="help" size={22} /></span>
              <span><b>Цусны даралт гэж юу вэ? Яаж хэмжих вэ?</b><small>Хоёр тоо юу гэсэн үг, зөв хэмжих 5 алхам</small></span>
              <Icon name="arrow" size={18} />
            </button>
            <div className={`grid2 bp-grid ${f.bp_skip ? "dim" : ""}`}>
              <NumberField big label="Дээд даралт" unit="мм.муб" value={f.ap_hi} onChange={(v) => set("ap_hi", v)} min={70} max={250} placeholder="120" error={show.ap_hi} hint="Том тоо (систол)" disabled={f.bp_skip} />
              <NumberField big label="Доод даралт" unit="мм.муб" value={f.ap_lo} onChange={(v) => set("ap_lo", v)} min={40} max={150} placeholder="80" error={show.ap_lo} hint="Жижиг тоо (диастол)" disabled={f.bp_skip} />
            </div>
            <label className="skipbp"><input type="checkbox" checked={f.bp_skip} onChange={(e) => { set("bp_skip", e.target.checked); setTouched(false); }} />
              <span><b>Даралтаа хэмжүүлж үзээгүй / мэдэхгүй</b><small>Үргэлжлүүлж болно — гэхдээ ML дүн гарахгүй. <button type="button" className="linkbtn" onClick={(e) => { e.preventDefault(); openHelp("nobp"); }}>Хаана хэмжүүлэх вэ?</button></small></span></label>
            {!f.bp_skip && chip && <div className={`bp-chip ${chip.c}`}><span className="d" />{f.ap_hi}/{f.ap_lo} — {chip.t}</div>}
            <aside className="tip"><Icon name="info" size={18} /><span>Хамгийн сүүлд хэмжсэн даралтаа оруулна уу. Хэмжигч байхгүй бол эмийн сан эсвэл өрхийн эмнэлэгт хэмжүүлнэ. <button type="button" className="linkbtn" onClick={() => openHelp("bp")}>Дэлгэрэнгүй</button></span></aside>
          </>
        )}

        {step === 2 && (
          <>
            {[["cholesterol", "Холестерин", "chol"], ["gluc", "Цусан дахь глюкоз (сахар)", "gluc"]].map(([k, label, topic]) => (
              <fieldset key={k} className="levelset">
                <legend>
                  {label}
                  <button type="button" className="linkbtn" onClick={() => openHelp(topic)}><Icon name="help" size={14} /> Хаанаас мэдэх вэ?</button>
                </legend>
                <div className="levels">
                  {LEVELS.map((l) => (
                    <button type="button" key={l.v} className={`level ${l.c} ${f[k] === l.v ? "on" : ""}`} aria-pressed={f[k] === l.v} onClick={() => set(k, l.v)}>
                      <b>{l.t}</b>
                    </button>
                  ))}
                </div>
                {show[k] && <span className="f-err">{show[k]}</span>}
              </fieldset>
            ))}
            <aside className="tip"><Icon name="info" size={18} /><span>Яг тоон утга шаардахгүй — шинжилгээний хариун дээрх дүгнэлтийг сонгоход хангалттай. Мэдэхгүй бол «Мэдэхгүй»-г сонго: бид «хэвийн» гэж тооцоод үр дүнд тэмдэглэнэ.</span></aside>
          </>
        )}

        {step === 3 && (
          <div className="choices">
            <Choice icon="alert" title="Тамхи татдаг уу?" desc="Одоо тамхи татаж байгаа эсэх" value={f.smoke} onChange={(v) => set("smoke", v)} error={show.smoke} onHelp={() => openHelp("smoke")} />
            <Choice icon="flask" title="Архи хэрэглэдэг үү?" desc="Тогтмол архи хэрэглэдэг эсэх" value={f.alco} onChange={(v) => set("alco", v)} error={show.alco} onHelp={() => openHelp("alco")} />
            <Choice icon="pulse" title="Хөдөлгөөн идэвхтэй юу?" desc="Тогтмол алхах, спортоор хичээллэх" value={f.active} onChange={(v) => set("active", v)} error={show.active} onHelp={() => openHelp("active")} />
          </div>
        )}

        {error && <div className="alert-box" role="alert"><Icon name="alert" size={18} /> {error}</div>}

        <div className="form-nav">
          {step > 0 ? <button type="button" className="btn ghost" onClick={back}><Icon name="back" size={16} /> Буцах</button> : <span />}
          <button type="button" className="btn primary lg" onClick={next} disabled={busy}>
            {busy ? "Боловсруулж байна…" : step < 3 ? <>Үргэлжлүүлэх <Icon name="arrow" size={16} /></> : <>Дүнгээ харах <Icon name="check" size={16} /></>}
          </button>
        </div>
      </section>
      <p className="fine center privacy"><Icon name="lock" size={13} /> Оруулсан мэдээллийг сервер хадгалахгүй. Зөвхөн та «Хадгалах» дарвал л таны бүртгэлд хадгална.</p>
    </div>
  );
}
