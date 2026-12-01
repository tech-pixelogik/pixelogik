-- Create the stories table for the dynamic CMS
CREATE TABLE IF NOT EXISTS public.stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Stories',
    image_url TEXT NOT NULL,
    date TEXT NOT NULL,
    show_on_homepage BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read the stories
CREATE POLICY "Allow public read access to stories" ON public.stories
    FOR SELECT
    USING (true);

-- Allow only authenticated users (admin) to insert/update/delete
CREATE POLICY "Allow authenticated users to insert stories" ON public.stories
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update stories" ON public.stories
    FOR UPDATE
    USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to delete stories" ON public.stories
    FOR DELETE
    USING (auth.role() = 'authenticated');

-- Insert some dummy data to get started
INSERT INTO public.stories (title, category, image_url, date, show_on_homepage)
VALUES 
(
    'Creating Event Experiences That Stay With Your Audience', 
    'Stories', 
    'https://images.unsplash.com/photo-1552168324-d612d77725e3?q=80&w=1000&auto=format&fit=crop', 
    '12 June 2026', 
    true
),
(
    'The Future of Digital Media Production', 
    'News', 
    'https://images.unsplash.com/photo-1601506521937-0121a7fc2a6b?q=80&w=1000&auto=format&fit=crop', 
    '15 July 2026', 
    true
) ON CONFLICT DO NOTHING;
