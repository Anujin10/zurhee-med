import { useEffect, useState } from "react";

// Хагас тойрог хэлбэрийн хэмжүүр. value: 0..1
export default function Gauge({ value, level }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setV(value), 120);
    return () => clearTimeout(t);
  }, [value]);
  const R = 90, C = Math.PI * R;
  return (
    <div className={`gauge ${level}`} role="img" aria-label={`Загварын гаралт ${Math.round(value * 100)} хувь`}>
      <svg viewBox="0 0 220 128">
        <path d="M20 110 A90 90 0 0 1 200 110" className="g-track" />
        <path d="M20 110 A90 90 0 0 1 200 110" className="g-fill" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - v) }} />
      </svg>
      <div className="g-num"><b>{Math.round(value * 100)}</b><span>%</span></div>
    </div>
  );
}
