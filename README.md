# Зүрхээ мэд – Heart Health AI Assistant

Зүрх судасны эрүүл мэндийн **эрсдэлийн үнэлгээ (ML)** болон **эх сурвалжтай AI зөвлөх (Gemini + RAG)**-ийг нэг веб апп дотор хослуулсан төсөл. AI Changemakers Capstone · Team 7.

> ⚠️ Мэдээлэл өгөх зорилготой. Эмчийн оношилгоо, эмчилгээг орлохгүй. Яаралтай үед **103**.

## 1. Бүтэц
```
backend/        FastAPI: /health /predict /advice /sources, RAG, аюулгүй байдлын дүрэм, ingest, тест
frontend/       React + Vite (Нүүр, Эрсдэл шалгах, Дүн, Миний түүх, AI зөвлөх чат, Төслийн тухай)
knowledge_base/ 20 эх сурвалжийн монгол хураангуй + sources.csv
ml/             ML багийн хэсэг + холболтын гэрээ (ml/README.md)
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

**Загварууд** (`python ml/train.py`): Logistic Regression, Random Forest, Gradient Boosting. Шилдгийг train дээрх 5-fold CV ROC-AUC-аар сонгосон.

(энд model_comparison.md-ийн хүснэгтийг хуулна)

Графикууд: `ml/results/eda_*.png`, `ml/results/model_*.png`.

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

| Горим | Зөв / 20 | Accuracy | Тайлбар |
|---|---|---|---|
| Локал BM25 + эшлэл (түлхүүргүй) | 19 / 20 | 95% | **Хөгжүүлэлтийн урьдчилсан хэмжилт**: асуултуудыг систем бичсэн багтай нэг хүн бэлтгэсэн тул хэт өөдрөг байж болно. Алдсан 1: «Тамхинаас гарсны дараа зүрхний эрсдэл…» асуултад үгийн хайлт буруу баримтыг (чихрийн шижин) түрүүлүүлсэн — dense (Gemini embedding) хайлт үүнийг сайжруулна гэж найдаж болох ч шалгаагүй |
| Gemini + Supabase pgvector | **[багийн хэмжилт]** | **[?]** | `run_eval.py`-ийг түлхүүртэй ажиллуулж, найруулгыг (1–5) гараар үнэлнэ |

Албан ёсны тоогоо дээрх хоёр дахь мөрөнд, гараар шалгасны дараа бөглөнө.

## 7. Ёс зүй ба хязгаарлалт
- Сургалтын өгөгдөл Монголын хүн амыг бүрэн төлөөлөхгүй; загварын үр дүн нь клиникийн онош биш, ирээдүйн өвчний магадлал биш.
- GenAI нь эмчийн зөвлөгөөг орлохгүй; эмийн тун, эм зогсоох/өөрчлөх, онош тавих асуултад зөвлөгөө өгөхгүй (`backend/app/safety.py`).
- Яаралтай шинж (цээж өвдөх, ухаан алдах, нэг талаар сулрах…) илрэхэд 103 руу чиглүүлнэ.
- Эрсдэл шалгахдаа оруулсан үзүүлэлтийг сервер хадгалахгүй. Нэвтэрсэн хэрэглэгч «Түүхэнд хадгалах»-ыг дарсан тохиолдолд л өөрийн бүртгэлд (RLS: зөвхөн өөрөө харна) хадгалагдана. Асуулт Gemini API руу илгээгдэнэ.
- Мэдлэгийн сангийн баримтууд ДЭМБ-ын хуудсуудын **монгол хураангуй** — эмчээр хянуулах шаардлагатай; эх сурвалжийн лицензийг `sources.csv`-д шалгана.
- Эх сурвалжид Монголын Эрүүл мэндийн яамны баримт, холестерины тусдаа баримт одоогоор алга.

## 8. AI хэрэгслийн ашиглалт
Claude (код, UI, мэдлэгийн сангийн хураангуйн эхний найруулга), ChatGPT (төлөвлөлт) — зорилгыг багаар баталгаажуулж тодруулна.

## 9. Deploy (Checkpoint 3)
Backend → Render (`render.yaml`), Frontend → Vercel (root `frontend`, Vite). Render дээр `CORS_ORIGINS`-д Vercel URL-ийг нэмнэ.

## 10. Багийн гишүүд
Team 7 – Ууганбаяр Анужин · Даваасамбуу Анужин · Ганболд Сарангоо · Дорждэрэм Наранжаргал · Эрдэнэбат Эгшиглэн
