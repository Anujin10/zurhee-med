# Checkpoint 2 — хяналтын жагсаалт (ML-ийг оруулаагүй)

Төлөв: ✅ кодод/репод бэлэн · 🟡 багийн гарт хийх үйлдэл шаардлагатай · ⛔ ML багийн хэсэг

## GenAI / RAG
- ✅ 20 тусдаа эх сурвалжийн бүртгэл — `knowledge_base/sources.csv` (ДЭМБ, ДЭМБ/Европ, ДЭМБ/EMRO)
- 🟡 Эх сурвалж бүрийн лицензийг шалгах — CSV-д «шалгах» гэж тэмдэглэсэн; **Монголын Эрүүл мэндийн яамны 1+ баримт нэмэхийг зөвлөе**
- 🟡 Баримтууд нь ДЭМБ-ын хуудсуудын **монгол хураангуй** (`document_XX.md`) — эмч/мэргэжилтнээр хянуулж, боломжтой бол эх PDF-ийг нэмнэ. Холестерины тусдаа баримт байхгүй (завсар)
- ✅ Chunking — `rag.split_text` (~900 тэмдэгт, давхцалтай) → 39 chunk (`python scripts/ingest.py --dry-run`)
- 🟡 Embedding + Supabase pgvector-д хадгалах — `scripts/supabase_schema.sql` ажиллуулаад `python scripts/ingest.py`
- 🟡 Gemini API ажиллаж байгаа — `.env`-д түлхүүр + `GEMINI_MODEL`
- ✅ RAG хариулт эх сурвалжтай — `/advice` (түлхүүргүй үед локал BM25 + эшлэл)
- ✅ 20 тест асуулт — `docs/testing/questions.json`
- 🟡 20 тестийн **албан ёсны** үнэлгээ — Gemini+pgvector-ээр `python scripts/run_eval.py`, дараа нь CSV-ийн «Монгол хэлний найруулга (1–5)» болон «Pass»-ыг **гараар** шалгана

## Backend
- ✅ FastAPI: `GET /`, `GET /health`, `GET /sources`, `POST /predict`, `POST /advice`
- ✅ Алдааны хариу зохицуулсан (422 баталгаажуулалт, 500 мессеж, Gemini/Supabase унавал локал рүү шилжинэ)
- ✅ Яаралтай/эм/онош асуултын аюулгүй байдлын дүрэм (`safety.py`) + нэгжийн тест (`pytest`)
- 🟡 Supabase, Gemini холболт шалгах (түлхүүр хэрэгтэй)
- 🟡 Swagger `/docs` дээр туршиж screenshot авах

## Frontend
- ✅ Нүүр · Эрсдэл шалгах (4 алхам, тайлбар самбартай) · Дүн · Миний түүх (нэвтрэлт) · AI чат (баруун буланд цонх + бүтэн хуудас) · Төслийн тухай · Backend холболт · Гар утас — `docs/screenshots/`
- 🟡 Нэвтрэлт: Supabase Auth-ыг жинхэнэ project-оор туршаагүй (mock серверээр л шалгасан) — `frontend/.env` + `assessments` SQL-ээр идэвхжүүлж туршина

## GitHub
- ✅ Folder бүтэц, README, requirements.txt, package.json, .gitignore, `.env.example`; түлхүүр ороогүй
- 🟡 Repo үүсгэж commit + push (README-ийн «GitHub-д оруулах» хэсэг)

## Нотолгоо (screenshot)
- 🟡 `/docs`, Supabase `documents` хүснэгт, RAG асуулт-хариулт — өөрсдөө авна
- ✅ Frontend дэлгэцүүд — `docs/screenshots/`
- ✅ 20 тестийн хүснэгт (локал горим) — `docs/testing/genai_evaluation.csv`

## ⛔ ML
Цэвэрлэсэн өгөгдөл · график · загваруудын харьцуулалт → `ml/README.md`-ийн гэрээгээр холбоно.

## Шинэчлэл (12/08)
- ✅ AI чатын цонх React portal ашиглан `document.body` руу гарсан — байрлал баруун доод буланд тогтвортой (гар утсанд бүтэн дэлгэц)
- ✅ Үзүүлэлт бүрийн тайлбар: даралт, БЖИ, нас/өндөр/жин, холестерин, глюкоз, тамхи, архи, хөдөлгөөн — «юу вэ · яаж хэмжих вэ · багаж байхгүй бол» хэсэгтэй
