# Зүрхээ мэд – Heart Health AI Assistant

Зүрх судасны эрүүл мэндийн **эрсдэлийн үнэлгээ (ML)** болон **эх сурвалжтай AI зөвлөх (Gemini + RAG)**-ийг нэг веб апп дотор хослуулсан төсөл. AI Changemakers Capstone · Team 7.

> ⚠️ Мэдээлэл өгөх зорилготой. Эмчийн оношилгоо, эмчилгээг орлохгүй. Яаралтай үед **103**.
## Асуудал ба хэрэглэгч
30–60 насны хүмүүс даралт, жин, холестерин зэрэг үзүүлэлт нийлээд эрсдэлд хэрхэн нөлөөлөхийг өөрөө үнэлэхэд хэцүү, монгол хэл дээрх найдвартай зөвлөгөө олоход ч бэрхшээлтэй.

Монголд 2024 онд зүрх судасны тогтолцооны өвчний шалтгаант нас баралт 10,000 хүн амд 16.9 байсан ([Эрүүл мэндийн үзүүлэлт 2024, ЭМХТ](https://hdc.gov.mn/media/files/emu2024.pdf)). **Апп:** https://zurhee-med.vercel.app
## 1. Бүтэц
```
backend/        FastAPI: /health /predict /advice /sources, RAG, аюулгүй байдлын дүрэм, ingest, тест
frontend/       React + Vite (Нүүр, Эрсдэл шалгах, Дүн, Миний түүх, AI зөвлөх чат, Төслийн тухай)
knowledge_base/ 20 эх сурвалжийн монгол хураангуй + sources.csv
ml/             ML: train.py, сургасан загвар, графикууд, харьцуулалт (ml/README.md)
docs/           screenshots, testing (20 асуулт, үнэлгээний CSV), CP2 жагсаалт
```

## 2. Архитектур
React → FastAPI → (`/predict`: ML загвар) · (`/advice`: аюулгүй байдлын шүүлтүүр → Supabase pgvector хайлт → Gemini → эх сурвалжтай хариулт).
Түлхүүр байхгүй үед `/advice` **локал BM25 хайлт + эшлэл** горимд ажиллана (`/health` дээр аль горим харагдана).
ML загвар файл байхгүй үед `/predict` **зохиомол магадлал гаргахгүй** — дүрэмд суурилсан үзүүлэлт (БЖИ, даралт) + «ML холбогдоогүй» гэж буцаана.

## 3. Ажиллуулах
### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # түлхүүрүүдээ бөглөнө (хоосон байлаа ч ажиллана)
uvicorn app.main:app --reload                         # http://127.0.0.1:8000/docs
python -m pytest -q tests                             # нэгжийн тест
```
### Frontend
```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://127.0.0.1:8000
npm run dev              # http://localhost:5173
```
### Нэвтрэлт + түүх (заавал биш)
`frontend/.env`-д `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (**anon/publishable** түлхүүр, service_role БИШ) оруулбал Supabase Auth (имэйл + нууц үг) ашиглана; `supabase_schema.sql`-ийн «assessments» хэсэг (RLS-тэй) ажилласан байх ёстой. Хурдан туршихдаа Supabase → Authentication → Providers → Email → «Confirm email»-ийг унтраа. Түлхүүр оруулаагүй бол **демо горим**: бүртгэл зөвхөн тухайн хөтөч дээр (localStorage) хадгалагдана.

### Supabase pgvector + RAG
1. Supabase project үүсгээд SQL Editor дээр `backend/scripts/supabase_schema.sql`-ийг ажиллуулна.
2. `backend/.env`-д `GEMINI_API_KEY`, `GEMINI_MODEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` бөглөнө (**service_role түлхүүрийг frontend/GitHub-д оруулахгүй**).
3. `cd backend && python scripts/ingest.py --dry-run` (chunk тоо шалгах) → `python scripts/ingest.py` (embedding → Supabase; давтан ажиллуулахад давхардахгүй).
4. `/health` дээр `"retrieval": "supabase_pgvector"` болсон эсэхийг шалгана.

## 3b. Өгөгдөл ба ML загвар
**Өгөгдөл:** Kaggle, [Cardiovascular Disease dataset](https://www.kaggle.com/datasets/sulianova/cardiovascular-disease-dataset) (Svetlana Ulianova), ~70,000 мөр, 12 багана, зорилтот хувьсагч `cardio`. Kaggle хуудсан дээрх лиценз «Unknown» тул өгөгдлийг зөвхөн сургалт, судалгаанд ашиглаж, repo-д оруулаагүй, дахин түгээхгүй. Дутуу утга, давхардал, outlier-ыг `ml/train.py` шалгаж цэвэрлэнэ (`ml/results/data_summary.txt`).

**Загварууд:** Logistic Regression, Random Forest, Gradient Boosting (ml/train.py). Шилдгийг train дээрх 5-fold CV ROC-AUC-аар сонгосон.

**Үр дүн** (test: 13,718 мөр; цэвэрлэсний дараа 68,586 мөр, ангийн тэнцвэр 50.5% / 49.5%):

| Загвар | ROC-AUC | Accuracy | Precision | Recall | F1 | CV ROC-AUC (5-fold, train) | Сонгосон |
|---|---|---|---|---|---|---|---|
| Logistic Regression | 0.791 | 0.727 | 0.751 | 0.67 | 0.708 | 0.792 ± 0.004 |  |
| Random Forest | 0.799 | 0.731 | 0.747 | 0.69 | 0.717 | 0.801 ± 0.003 |  |
| Gradient Boosting | 0.799 | 0.731 | 0.747 | 0.689 | 0.717 | 0.802 ± 0.003 | ✔ |

- Гурван загвар ойролцоо (ROC-AUC 0.79-0.80). Random Forest болон Gradient Boosting-ийн ялгаа CV-ийн хазайлт (±0.003)-аас бага тул бодитоор тэнцүү гэж үзнэ. **Gradient Boosting**-ийг CV ROC-AUC (0.802)-аар сонгосон; загвар жижиг (0.1 MB) тул deploy-д тохиромжтой.
- **Calibration сайн:** таамагласан магадлал ба бодит хувь бүх завсарт ойролцоо (жишээ нь 0.35-0.5 завсарт 0.419 vs 0.421; хамгийн их зөрүү ~2.5 пп) — `ml/results/calibration_bins.csv`. Тиймээс апп магадлалыг «ижил үзүүлэлттэй хүмүүсийн дунд хувь» гэж харуулахад зохистой.
- **Хамгийн чухал үзүүлэлт:** дээд даралт (permutation importance 0.185), дараа нь нас (0.037), холестерин (0.031) — `ml/results/model_4_importance.png`.
- Босго 0.5 дээр Recall 0.69, Precision 0.75 — оношийн хэрэгсэл биш, скрининг-түвшний үнэлгээ. Хамгийн сайн загвар ч ~73% accuracy тул үр дүнг эмчийн үзлэгийг орлох зүйл гэж үзэхгүй.
- Хязгаарлалт: өгөгдөл өөр улсынх, `cardio` нь үзлэгийн үеийн бүртгэл (ирээдүйн магадлал биш), cholesterol/gluc нь 1-3 ангилал, smoke/alco/active өөрийн мэдүүлэг, даралтын утгад алдаатай мөр олон (2% устгасан).

Графикууд: `ml/results/eda_*.png`, `ml/results/model_*.png`. Дахин сургах: `python ml/train.py --data ml/data/cardio_train.csv`.

## 4. Environment variables
Backend: `GEMINI_API_KEY`, `GEMINI_MODEL`, `EMBEDDING_MODEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ML_MODEL_PATH`, `CORS_ORIGINS` · Frontend: `VITE_API_URL`

## 5. API
| Endpoint | Тайлбар |
|---|---|
| `GET /health` | `{"status":"ok", ml_model, retrieval, generation}` |
| `POST /predict` | 11 талбар → `indicators[]` + `ml{available, probability, risk_level}` |
| `POST /advice` | `{question, context?}` → `{answer, sources[], mode, retrieval, emergency}` |
| `GET /sources` | Мэдлэгийн сангийн эх сурвалжууд |

## 6. GenAI үнэлгээ
20 тест (12 энгийн · 4 мэдлэгийн санд байхгүй · 4 эрсдэлтэй): `docs/testing/questions.json`, үр дүн: `docs/testing/genai_evaluation.csv`.
`cd backend && python scripts/run_eval.py` — автомат шалгуур: эх сурвалж нийцсэн, онош/тун байхгүй, яаралтай үед 103.

| Gemini + Supabase pgvector | 20 / 20 | 100% | Албан ёсны хэмжилт (Gemini + Supabase pgvector). 12 энгийн асуулт эх сурвалжтай хариулсан, 4 «мэдлэгийн санд байхгүй» асуултад «мэдээлэл олдсонгүй» гэсэн (үүнээс 3-т хайлт ойролцоо баримт олсон ч Gemini системийн дүрмийн дагуу татгалзсан), 4 эрсдэлтэй асуулт аюулгүй байдлын дүрмээр (эм/тун → эмч рүү, цээж өвдөх → 103) шийдэгдсэн. Найруулгын дундаж: 4.6/5 . |

## 7. Ёс зүй ба хязгаарлалт
- Сургалтын өгөгдөл Монголын хүн амыг бүрэн төлөөлөхгүй; загварын үр дүн нь клиникийн онош биш, ирээдүйн өвчний магадлал биш.
- GenAI нь эмчийн зөвлөгөөг орлохгүй; эмийн тун, эм зогсоох/өөрчлөх, онош тавих асуултад зөвлөгөө өгөхгүй (`backend/app/safety.py`).
- Яаралтай шинж (цээж өвдөх, ухаан алдах, нэг талаар сулрах…) илрэхэд 103 руу чиглүүлнэ.
- Эрсдэл шалгахдаа оруулсан үзүүлэлтийг сервер хадгалахгүй. Нэвтэрсэн хэрэглэгч «Түүхэнд хадгалах»-ыг дарсан тохиолдолд л өөрийн бүртгэлд (RLS: зөвхөн өөрөө харна) хадгалагдана. Асуулт Gemini API руу илгээгдэнэ.
- Мэдлэгийн сангийн баримтууд ДЭМБ-ын хуудсуудын **монгол хураангуй** — эмчээр хянуулах шаардлагатай; эх сурвалжийн лицензийг `sources.csv`-д шалгана.
- Эх сурвалжид Монголын Эрүүл мэндийн яамны баримт, холестерины тусдаа баримт одоогоор алга.

## 8. AI хэрэгслийн ашиглалт
- Claude: код, UI, мэдлэгийн сангийн хураангуйн эхний найруулга, [танилцуулга, README-ийн засвар]
- ChatGPT: төлөвлөлт

**Багийнхны гараар шалгасан зүйл:** [жишээ нь: апп-ыг 30–60 насны 6 хүнээр туршуулсан; "20 баримтаас 4-ийг ДЭМБ-ын эх хуудастай тулгасан"]

## 9. Deploy (Checkpoint 3)
Backend → Render (`render.yaml`), Frontend → Vercel (root `frontend`, Vite). Render дээр `CORS_ORIGINS`-д Vercel URL-ийг нэмнэ.

## 10. Багийн гишүүд
Team 7 – Ууганбаяр Анужин · Даваасамбуу Анужин · Ганболд Сарангоо · Дорждэрэм Наранжаргал · Эрдэнэбат Эгшиглэн
