#!/usr/bin/env python3
"""Зүрхээ мэд: ML сургалт. Нэг командаар CP2-ын ML шаардлагыг бүрэн хангана:
  цэвэрлэсэн өгөгдөл -> график -> 3 загвар сургаж харьцуулах -> шилдгийг backend-д зориулж хадгалах.

Ажиллуулах (backend-ийн venv дотор, sklearn хувилбар таарахын тулд):
    pip install matplotlib
    python ml/train.py --data ml/data/cardio_train.csv

Өгөгдөл: Kaggle "Cardiovascular Disease dataset" (sulianova), cardio_train.csv (sep=';', ~70,000 мөр).
Гаралт:
  ml/model/cardio_model.joblib   <- backend /predict үүнийг уншина (preprocessing pipeline дотроо)
  ml/results/*.png, *.csv, *.md, *.txt  <- CP2-ын нотолгоо, README-д оруулна
"""
import argparse
import datetime as dt
import json
import platform
from pathlib import Path

import joblib
import matplotlib
import numpy as np
import pandas as pd
import sklearn

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from sklearn.compose import ColumnTransformer  # noqa: E402
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier  # noqa: E402
from sklearn.inspection import permutation_importance  # noqa: E402
from sklearn.linear_model import LogisticRegression  # noqa: E402
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, precision_score,  # noqa: E402
                             recall_score, roc_auc_score, roc_curve)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split  # noqa: E402
from sklearn.pipeline import Pipeline  # noqa: E402
from sklearn.preprocessing import OneHotEncoder, StandardScaler  # noqa: E402

# backend/app/ml_model.py -> FEATURE_COLUMNS-тэй яг ижил дараалал
FEATURES = ["age", "gender", "height", "weight", "ap_hi", "ap_lo",
            "cholesterol", "gluc", "smoke", "alco", "active"]
LABELS = {"age": "Нас", "gender": "Хүйс", "height": "Өндөр", "weight": "Жин", "ap_hi": "Дээд даралт",
          "ap_lo": "Доод даралт", "cholesterol": "Холестерин", "gluc": "Глюкоз", "smoke": "Тамхи",
          "alco": "Архи", "active": "Хөдөлгөөн"}
SEED = 42


def load_and_clean(path: Path):
    log = []
    raw = pd.read_csv(path, sep=";")
    if raw.shape[1] == 1:  # зарим хуулбар таслалтай байдаг
        raw = pd.read_csv(path)
    log.append(f"Анхны хэмжээ: {raw.shape[0]:,} мөр × {raw.shape[1]} багана")
    log.append("Баганууд: " + ", ".join(raw.columns))
    miss = raw.isna().sum()
    log.append("Дутуу утга: " + ("байхгүй" if miss.sum() == 0 else miss[miss > 0].to_dict().__str__()))
    d = raw.drop(columns=[c for c in ["id"] if c in raw.columns])
    dup = int(d.duplicated().sum())
    d = d.drop_duplicates()
    log.append(f"Давхардсан мөр устгасан: {dup:,}")
    d = d.copy()
    d["age"] = d["age"] / 365.25  # өгөгдөлд нас ХОНОГООР байдаг -> жил
    n0 = len(d)
    rules = {
        "ap_hi 70-250 биш": ~d.ap_hi.between(70, 250),
        "ap_lo 40-150 биш": ~d.ap_lo.between(40, 150),
        "ap_hi <= ap_lo": d.ap_hi <= d.ap_lo,
        "өндөр 120-220см биш": ~d.height.between(120, 220),
        "жин 30-250кг биш": ~d.weight.between(30, 250),
        "нас 18-100 биш": ~d.age.between(18, 100),
    }
    bad = np.zeros(len(d), dtype=bool)
    for name, m in rules.items():
        log.append(f"  outlier — {name}: {int(m.sum()):,}")
        bad |= m.to_numpy()
    d = d[~bad]
    log.append(f"Outlier устгасны дараа: {len(d):,} мөр (устгасан {n0 - len(d):,}, {100 * (n0 - len(d)) / n0:.1f}%)")
    bal = d["cardio"].value_counts(normalize=True).sort_index()
    log.append(f"Ангийн тэнцвэр: cardio=0 {bal.get(0, 0):.1%}, cardio=1 {bal.get(1, 0):.1%}")
    log.append("Тайлбар: cholesterol, gluc нь лабын тоо БИШ, 1-3 ангилал; smoke/alco/active нь өөрийн мэдүүлэг.")
    return d, log


def eda(d: pd.DataFrame, out: Path):
    d = d.copy()
    d["bmi"] = d.weight / (d.height / 100) ** 2
    fig, ax = plt.subplots(1, 3, figsize=(17, 4.6))
    age = pd.cut(d.age, [29, 40, 45, 50, 55, 60, 70], right=False)
    (d.groupby(age, observed=True)["cardio"].mean() * 100).plot.bar(ax=ax[0], color="#c2303a")
    ax[0].set(title="Насны бүлгээр зүрх судасны өвчинтэй гэж бүртгэгдсэн хувь", ylabel="%", xlabel="нас")
    bp = pd.cut(d.ap_hi, [0, 120, 130, 140, 160, 300], right=False, labels=["<120", "120-129", "130-139", "140-159", "160+"])
    (d.groupby(bp, observed=True)["cardio"].mean() * 100).plot.bar(ax=ax[1], color="#c47f10")
    ax[1].set(title="Дээд даралтаар", ylabel="%", xlabel="дээд даралт, мм.муб")
    bm = pd.cut(d.bmi, [0, 18.5, 25, 30, 35, 100], right=False, labels=["<18.5", "18.5-24.9", "25-29.9", "30-34.9", "35+"])
    (d.groupby(bm, observed=True)["cardio"].mean() * 100).plot.bar(ax=ax[2], color="#2a6f9e")
    ax[2].set(title="Биеийн жингийн индексээр (BMI)", ylabel="%", xlabel="BMI")
    for a in ax:
        a.tick_params(axis="x", rotation=30)
        a.set_ylim(0, 100)
    plt.tight_layout(); plt.savefig(out / "eda_1_cardio_rate.png", dpi=150); plt.close()

    corr = d[FEATURES + ["bmi", "cardio"]].corr()["cardio"].drop("cardio").sort_values()
    plt.figure(figsize=(7, 5))
    corr.rename(index={**LABELS, "bmi": "BMI"}).plot.barh(color=["#c2303a" if v > 0 else "#2a6f9e" for v in corr])
    plt.title("cardio-той корреляци (сул шугаман холбоо)"); plt.tight_layout()
    plt.savefig(out / "eda_2_correlation.png", dpi=150); plt.close()

    fig, ax = plt.subplots(1, 2, figsize=(11, 4))
    d["cardio"].value_counts().sort_index().rename({0: "Үгүй", 1: "Тийм"}).plot.bar(ax=ax[0], color=["#2f7d4f", "#c2303a"])
    ax[0].set(title="Зорилтот хувьсагч cardio", ylabel="мөрийн тоо"); ax[0].tick_params(axis="x", rotation=0)
    d["age"].plot.hist(bins=30, ax=ax[1], color="#6d625d"); ax[1].set(title="Насны тархалт (жил)", xlabel="нас")
    plt.tight_layout(); plt.savefig(out / "eda_3_distributions.png", dpi=150); plt.close()


def build_models():
    num, cat = ["age", "height", "weight", "ap_hi", "ap_lo"], ["cholesterol", "gluc"]
    lr = Pipeline([("prep", ColumnTransformer([("num", StandardScaler(), num),
                                                ("cat", OneHotEncoder(handle_unknown="ignore"), cat)],
                                               remainder="passthrough")),
                   ("clf", LogisticRegression(max_iter=2000))])
    rf = Pipeline([("clf", RandomForestClassifier(n_estimators=200, max_depth=12, min_samples_leaf=10,
                                                   n_jobs=-1, random_state=SEED))])
    gb = Pipeline([("clf", HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05, max_depth=6,
                                                           early_stopping=True, random_state=SEED))])
    return {"Logistic Regression": lr, "Random Forest": rf, "Gradient Boosting": gb}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="ml/data/cardio_train.csv")
    ap.add_argument("--out", default="ml")
    ap.add_argument("--no-cv", action="store_true", help="cross-validation алгасах (хурдан)")
    a = ap.parse_args()
    out = Path(a.out); (out / "results").mkdir(parents=True, exist_ok=True); (out / "model").mkdir(parents=True, exist_ok=True)
    res = out / "results"

    d, log = load_and_clean(Path(a.data))
    (res / "data_summary.txt").write_text("\n".join(log), encoding="utf-8")
    print("\n".join(log))
    eda(d, res)

    X, y = d[FEATURES], d["cardio"]
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)
    print(f"\nTrain {len(Xtr):,} / Test {len(Xte):,}")
    models, rows, probs = build_models(), [], {}
    for name, m in models.items():
        cv = None
        if not a.no_cv:
            s = cross_val_score(m, Xtr, ytr, cv=StratifiedKFold(5, shuffle=True, random_state=SEED), scoring="roc_auc")
            cv = (s.mean(), s.std())
        m.fit(Xtr, ytr)
        p = m.predict_proba(Xte)[:, 1]; h = (p >= 0.5).astype(int); probs[name] = p
        rows.append({"Загвар": name, "ROC-AUC": roc_auc_score(yte, p), "Accuracy": accuracy_score(yte, h),
                     "Precision": precision_score(yte, h), "Recall": recall_score(yte, h), "F1": f1_score(yte, h),
                     "CV ROC-AUC (5-fold, train)": f"{cv[0]:.3f} ± {cv[1]:.3f}" if cv else "-",
                     "_cv": cv[0] if cv else roc_auc_score(yte, p)})
        print(f"{name}: AUC={rows[-1]['ROC-AUC']:.3f} F1={rows[-1]['F1']:.3f}")
    tbl = pd.DataFrame(rows)
    best = tbl.sort_values("_cv").iloc[-1]["Загвар"]  # сонголтыг CV-ээр (test-д тулгуурлахгүй)
    tbl["Сонгосон"] = np.where(tbl["Загвар"] == best, "✔", "")
    tbl = tbl.drop(columns="_cv")
    for c in ["ROC-AUC", "Accuracy", "Precision", "Recall", "F1"]:
        tbl[c] = tbl[c].round(3)
    tbl.to_csv(res / "model_comparison.csv", index=False, encoding="utf-8-sig")
    (res / "model_comparison.md").write_text(tbl.to_markdown(index=False) if _has_tabulate() else _md(tbl), encoding="utf-8")
    print("\n" + _md(tbl)); print(f"\nШилдэг (CV ROC-AUC): {best}")

    plt.figure(figsize=(5.5, 5))
    for n, p in probs.items():
        f, t, _ = roc_curve(yte, p); plt.plot(f, t, label=f"{n} (AUC {roc_auc_score(yte, p):.3f})")
    plt.plot([0, 1], [0, 1], "k--"); plt.xlabel("False positive rate"); plt.ylabel("True positive rate")
    plt.title("ROC муруй (test)"); plt.legend(loc="lower right"); plt.tight_layout(); plt.savefig(res / "model_1_roc.png", dpi=150); plt.close()

    bp = probs[best]
    bins = pd.cut(bp, [0, .2, .35, .5, .6, .8, 1.0001], right=False)
    cal = pd.DataFrame({"p": bp, "y": yte.to_numpy(), "b": bins}).groupby("b", observed=True).agg(
        n=("y", "size"), predicted=("p", "mean"), actual=("y", "mean")).round(3)
    cal.to_csv(res / "calibration_bins.csv", encoding="utf-8-sig")
    plt.figure(figsize=(5.5, 5)); plt.plot([0, 1], [0, 1], "k--")
    plt.plot(cal.predicted, cal.actual, "o-", color="#c2303a"); plt.xlabel("Таамагласан магадлал"); plt.ylabel("Бодит хувь")
    plt.title(f"Calibration — {best}"); plt.tight_layout(); plt.savefig(res / "model_2_calibration.png", dpi=150); plt.close()

    cm = confusion_matrix(yte, (bp >= .5).astype(int))
    plt.figure(figsize=(4.5, 4)); plt.imshow(cm, cmap="Reds")
    for (i, j), v in np.ndenumerate(cm): plt.text(j, i, f"{v:,}", ha="center", va="center")
    plt.xticks([0, 1], ["0", "1"]); plt.yticks([0, 1], ["0", "1"]); plt.xlabel("Таамагласан"); plt.ylabel("Бодит")
    plt.title(f"Confusion matrix — {best}"); plt.tight_layout(); plt.savefig(res / "model_3_confusion.png", dpi=150); plt.close()

    samp = Xte.sample(min(4000, len(Xte)), random_state=SEED)
    pi = permutation_importance(models[best], samp, yte.loc[samp.index], scoring="roc_auc", n_repeats=5,
                                random_state=SEED, n_jobs=1)
    imp = pd.Series(pi.importances_mean, index=FEATURES).sort_values()
    plt.figure(figsize=(7, 5)); imp.rename(index=LABELS).plot.barh(color="#c2303a")
    plt.xlabel("ROC-AUC буурах хэмжээ (permutation importance)"); plt.title(f"Хамгийн чухал үзүүлэлтүүд — {best}")
    plt.tight_layout(); plt.savefig(res / "model_4_importance.png", dpi=150); plt.close()
    imp.sort_values(ascending=False).round(4).to_csv(res / "feature_importance.csv", header=["importance"], encoding="utf-8-sig")

    final = models[best]
    final.version = f"{best.lower().replace(' ', '-')}-{dt.date.today().isoformat()}"
    mp = out / "model" / "cardio_model.joblib"
    joblib.dump(final, mp, compress=3)
    mb = mp.stat().st_size / 1e6
    env = (f"python {platform.python_version()}\nscikit-learn=={sklearn.__version__}\npandas=={pd.__version__}\n"
           f"numpy=={np.__version__}\njoblib=={joblib.__version__}\n")
    (res / "environment.txt").write_text(env + f"\nМодель: {best}, {mb:.1f} MB\nbackend/requirements.txt-д: scikit-learn=={sklearn.__version__}\n")
    (res / "metrics.json").write_text(json.dumps({"best": best, "model_file": str(mp), "size_mb": round(mb, 1),
                                                   "n_train": len(Xtr), "n_test": len(Xte)}, ensure_ascii=False, indent=1))
    print(f"\nХадгалсан: {mp} ({mb:.1f} MB){'  ⚠ 100MB-аас их, GitHub-д орохгүй!' if mb > 95 else ''}")
    print("Дараа нь backend-ээ дахин асаагаад /health дээр ml_model=connected эсэхийг шалга.")


def _has_tabulate():
    try:
        import tabulate  # noqa: F401
        return True
    except ImportError:
        return False


def _md(df: pd.DataFrame) -> str:
    cols = list(df.columns)
    lines = ["| " + " | ".join(cols) + " |", "|" + "|".join("---" for _ in cols) + "|"]
    lines += ["| " + " | ".join(str(v) for v in r) + " |" for r in df.to_numpy()]
    return "\n".join(lines)


if __name__ == "__main__":
    main()
