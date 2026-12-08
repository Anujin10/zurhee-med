-- Supabase SQL Editor дээр нэг удаа ажиллуулна.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    content       TEXT NOT NULL,
    source_title  TEXT NOT NULL,
    source_url    TEXT,
    embedding     VECTOR(768),
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION match_documents(
    query_embedding VECTOR(768),
    match_count INT DEFAULT 5
)
RETURNS TABLE (id BIGINT, content TEXT, source_title TEXT, source_url TEXT, similarity FLOAT)
LANGUAGE SQL STABLE
AS $$
    SELECT d.id, d.content, d.source_title, d.source_url,
           1 - (d.embedding <=> query_embedding) AS similarity
    FROM documents d
    WHERE d.embedding IS NOT NULL
    ORDER BY d.embedding <=> query_embedding
    LIMIT match_count;
$$;

-- Frontend-ээс шууд хандахгүй тул RLS идэвхжүүлж, зөвхөн service_role (backend) ашиглана.
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- ===================== Хэрэглэгчийн түүх (Frontend-ийн нэвтрэлт) =====================
-- Supabase → Authentication → Providers: Email идэвхтэй байх ёстой.
-- Хурдан туршихдаа Authentication → Sign In / Providers → "Confirm email"-ийг унтрааж болно.
CREATE TABLE IF NOT EXISTS assessments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    input       JSONB NOT NULL,
    indicators  JSONB NOT NULL,
    ml          JSONB
);
CREATE INDEX IF NOT EXISTS assessments_user_created_idx ON assessments (user_id, created_at DESC);

ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;
-- Хэрэглэгч ЗӨВХӨН өөрийн мөрийг харна/нэмнэ/устгана (anon key frontend-д байлаа ч аюулгүй)
DROP POLICY IF EXISTS "own select" ON assessments;
DROP POLICY IF EXISTS "own insert" ON assessments;
DROP POLICY IF EXISTS "own delete" ON assessments;
CREATE POLICY "own select" ON assessments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own insert" ON assessments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own delete" ON assessments FOR DELETE TO authenticated USING (auth.uid() = user_id);
