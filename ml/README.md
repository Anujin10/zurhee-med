# ML хэсэг: Зүрхээ мэд

## Хурдан ажиллуулах (CP2-ын ML шаардлагыг бүгдийг гаргана, ~2-5 минут)
1. Kaggle-аас **Cardiovascular Disease dataset** (sulianova) татаж `cardio_train.csv`-ийг `ml/data/` дотор тавина
   (https://www.kaggle.com/datasets/sulianova/cardiovascular-disease-dataset). Өгөгдлийг GitHub-д оруулахгүй (`.gitignore`-д байгаа), лиценз «Unknown».
2. Backend-ийн venv дотор (sklearn хувилбар backend-тэй таарахын тулд):
   ```
   cd backend && venv\Scripts\activate        # Mac/Linux: source venv/bin/activate
   pip install matplotlib
   cd .. && python ml/train.py --data ml/data/cardio_train.csv
   ```
3. Үүнээс гарах зүйлс:
   - `ml/model/cardio_model.joblib`: backend `/predict` уншина (preprocessing pipeline дотроо)
   - `ml/results/model_comparison.csv|md`: 3 загварын харьцуулсан хүснэгт (ROC-AUC, Accuracy, Precision, Recall, F1, 5-fold CV)
   - `ml/results/eda_*.png`, `model_*.png`: графикууд (насны бүлэг, даралт, BMI, корреляци, ROC, calibration, confusion matrix, чухал үзүүлэлт)
   - `ml/results/data_summary.txt`: мөр, багана, дутуу утга, давхардал, outlier, ангийн тэнцвэр
4. Backend-ээ дахин асаана. `/health` дээр `"ml_model":"connected"` болно.
5. `git add -f ml/model/cardio_model.joblib ml/results` → commit → push.
6. `ml/results/model_comparison.md`-г README-ийн «Загвар» хүснэгтэд хуулна.

Хэрэв Colab ашиглах бол: `cardio_train.csv`-ээ upload хийгээд `!python train.py --data cardio_train.csv --out out` ажиллуулна.

## Аргачлал
- **Цэвэрлэгээ:** давхардал устгана; `age` хоногоос жил болгоно (/365.25); даралт (ap_hi 70-250, ap_lo 40-150, ap_hi > ap_lo), өндөр, жингийн утгыг backend-ийн шалгалтын хязгаартай ижил байдлаар шүүнэ.
- **Загвар:** Logistic Regression (scaler + one-hot), Random Forest, Gradient Boosting (HistGradientBoosting). 80/20 stratified хуваалт.
- **Шилдгийг сонгох:** train дээрх 5-fold CV ROC-AUC-аар (test-ийг сонголтод ашиглахгүй).
- **Тайлбар:** permutation importance (`model_4_importance.png`), calibration (`model_2_calibration.png`).
- **Хязгаарлалт:** `cardio` = үзлэгийн үед өвчтэй гэж бүртгэгдсэн эсэх, ирээдүйн магадлал биш. Өгөгдөл өөр улсынх, cholesterol/gluc нь 1-3 ангилал. Апп үр дүнг «ижил үзүүлэлттэй хүмүүсийн дунд» гэж тайлбарлана.
- **Босго:** `backend/app/config.py` дахь `RISK_THRESHOLDS` (0.35 / 0.60) нь түр утга. `ml/results/calibration_bins.csv`-ийг хараад (таамагласан магадлал ба бодит хувь) тохируул.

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

## CP2-ийн ML шаардлага (удирдамж)
Цэвэрлэсэн өгөгдөл · дор хаяж 1 график · 2+ загварын харьцуулалт (CP1 зөвлөмж: Logistic Regression, Random Forest, XGBoost; Accuracy/Precision/Recall/F1/ROC-AUC).
Багийн ажлын файлуудыг (notebook, `train.py`, график) энэ хавтсанд хийнэ.
