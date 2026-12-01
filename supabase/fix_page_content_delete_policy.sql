-- Allow logged-in admins to delete rows in page_content.
--
-- Why: setup_cms.sql only created SELECT, INSERT and UPDATE policies, so with Row Level Security
-- on, every DELETE from the app is silently blocked (0 rows removed, no error). That is why renaming
-- a project/service slug left the old record behind, and why removing a project from the list left
-- its detail page behind.
--
-- How to run: Supabase dashboard -> SQL Editor -> paste this -> Run. Safe to run more than once.

DROP POLICY IF EXISTS "Allow authenticated users to delete" ON public.page_content;

CREATE POLICY "Allow authenticated users to delete" ON public.page_content
    FOR DELETE
    USING (auth.role() = 'authenticated');
