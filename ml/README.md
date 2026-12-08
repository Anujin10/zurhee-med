# ML хэсэг (ML хариуцсан гишүүнд)

Backend-ийн `/predict` нь загварыг **`ml/model/cardio_model.joblib`** файлаас уншина
(`ML_MODEL_PATH`-аар солих боломжтой). Файл байхгүй бол апп «ML загвар холбогдоогүй» гэж
**шударгаар** харуулна — зохиомол магадлал гаргахгүй.

## Гэрээ (энэ 3 зүйлийг баталгаажуулна уу)

1. **Файл**: `joblib.dump(pipeline, "ml/model/cardio_model.joblib")` — preprocessing (scaling, feature engineering,
   жишээ нь БЖИ тооцоолол) **pipeline дотор** байна. `predict_proba(df)[0][1]` = эерэг ангийн магадлал.
2. **Оролт** — `pandas.DataFrame`, нэг мөр, дараах баганатай (`backend/app/ml_model.py` → `FEATURE_COLUMNS`):

| багана | утга |
|---|---|
| age | нас, **жилээр** (өгөгдөл өдрөөр байвал pipeline дотор хөрвүүл) |
| gender | 1 = эмэгтэй, 2 = эрэгтэй |
| height | см |
| weight | кг |
| ap_hi / ap_lo | дээд / доод даралт, мм.муб |
| cholesterol | 1 хэвийн, 2 хэвийнээс дээш, 3 маш өндөр |
| gluc | 1 / 2 / 3 |
| smoke, alco, active | 0 / 1 |

   Хэрэв таны сургасан баганууд өөр бол `FEATURE_COLUMNS` болон `ml_model.predict()` доторх `row`-ыг тааруулна.
3. **Гаралтын ангилал**: `backend/app/config.py` → `RISK_THRESHOLDS = {"low": 0.35, "high": 0.60}`.
   Эдгээр нь **түр утга** — өөрийн үр дүнгээр (ROC, calibration) тохируулна.

Нэмэлт: загварт `version` attribute байвал хариунд орно. SHAP зэргээр «top_factors» гаргах бол
`MLResult.top_factors = [{"name","label","effect"}]` бүтцээр буцаавал Үр дүнгийн дэлгэц автоматаар харуулна.

## CP2-д ML багийн хэсэг (удирдамж)
Цэвэрлэсэн өгөгдөл · дор хаяж 1 график · 2+ загварын харьцуулалт (CP1 зөвлөмж: Logistic Regression, Random Forest, XGBoost; Accuracy/Precision/Recall/F1/ROC-AUC).
Багийн ажлын файлуудыг (notebook, `train.py`, график) энэ хавтсанд хийнэ.
