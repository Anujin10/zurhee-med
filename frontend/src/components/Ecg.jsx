// Нүүр хуудасны гол анимац: ECG шугам
export default function Ecg({ className = "" }) {
  const d = "M0 60 H120 L140 60 L152 22 L168 100 L184 40 L196 60 H330 L350 60 L362 26 L378 96 L394 44 L406 60 H540 L560 60 L572 22 L588 100 L604 40 L616 60 H800";
  return (
    <svg className={`ecg ${className}`} viewBox="0 0 800 120" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} className="ecg-ghost" />
      <path d={d} className="ecg-line" pathLength="1" />
    </svg>
  );
}
