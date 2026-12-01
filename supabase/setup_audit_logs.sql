-- Optional Migration: Dedicated Audit Logs Table for Pixelogik CMS
-- By default, the application already stores audit logs in page_content (id = 'database_audit_logs').
-- Running this script in Supabase SQL Editor enables an independent public.audit_logs table.

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id TEXT PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    action TEXT NOT NULL,
    page TEXT NOT NULL,
    page_id TEXT NOT NULL,
    path TEXT,
    summary TEXT NOT NULL,
    user_email TEXT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes for ultra-fast filtering and sorting
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_page_id ON public.audit_logs (page_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs (action);

-- Enable Row Level Security (RLS)
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users (admin) to read audit logs
CREATE POLICY "Allow authenticated users to read audit_logs" ON public.audit_logs
    FOR SELECT
    USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert audit logs
CREATE POLICY "Allow authenticated users to insert audit_logs" ON public.audit_logs
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to delete/truncate audit logs (admin purge)
CREATE POLICY "Allow authenticated users to delete audit_logs" ON public.audit_logs
    FOR DELETE
    USING (auth.role() = 'authenticated');

-- Optional automated database trigger on page_content (if desired at PostgreSQL level):
/*
CREATE OR REPLACE FUNCTION public.log_page_content_changes()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_logs (
        id,
        timestamp,
        action,
        page,
        page_id,
        path,
        summary,
        user_email,
        details
    ) VALUES (
        'pg_trig_' || extract(epoch from now())::bigint || '_' || substr(md5(random()::text), 1, 6),
        now(),
        CASE
            WHEN TG_OP = 'INSERT' THEN 'CREATE'
            WHEN TG_OP = 'DELETE' THEN 'DELETE'
            ELSE 'UPDATE'
        END,
        COALESCE(NEW.id, OLD.id),
        COALESCE(NEW.id, OLD.id),
        '/admin',
        'Database update on ' || COALESCE(NEW.id, OLD.id),
        'postgres_trigger',
        jsonb_build_object(
            'operation', TG_OP,
            'oldContent', OLD.content,
            'newContent', NEW.content
        )
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_page_content_audit ON public.page_content;
CREATE TRIGGER trg_page_content_audit
AFTER INSERT OR UPDATE OR DELETE ON public.page_content
FOR EACH ROW
EXECUTE FUNCTION public.log_page_content_changes();
*/
