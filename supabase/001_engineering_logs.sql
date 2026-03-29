-- Engineering Activity Log table
-- Synced nightly from Google Sheet via teacher's local machine
-- Enables FORGE to query student activity data via Supabase MCP

CREATE TABLE IF NOT EXISTS public.engineering_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL,
    student_name text NOT NULL,
    course text NOT NULL,
    period text NOT NULL,
    project_name text,
    session_date date NOT NULL,
    time_in time,
    time_out time,
    duration_hours numeric(4,2),
    task_description text,
    skills_used text[],
    progress_made text,
    evidence_url text,
    self_rating integer CHECK (self_rating BETWEEN 1 AND 5),
    reflection text,
    goals_next text,
    week_number integer,
    submitted_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_eng_logs_email ON public.engineering_logs (email);
CREATE INDEX IF NOT EXISTS idx_eng_logs_course_period ON public.engineering_logs (course, period);
CREATE INDEX IF NOT EXISTS idx_eng_logs_date ON public.engineering_logs (session_date DESC);
CREATE INDEX IF NOT EXISTS idx_eng_logs_week ON public.engineering_logs (week_number);

-- Enable RLS (row-level security)
ALTER TABLE public.engineering_logs ENABLE ROW LEVEL SECURITY;

-- Allow service role full access (for sync script)
CREATE POLICY "Service role full access"
    ON public.engineering_logs
    FOR ALL
    USING (true)
    WITH CHECK (true);
