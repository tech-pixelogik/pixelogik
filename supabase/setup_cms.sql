-- Create the page_content table to store dynamic homepage content
CREATE TABLE IF NOT EXISTS public.page_content (
    id TEXT PRIMARY KEY,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.page_content ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read the content (publicly visible on homepage)
CREATE POLICY "Allow public read access" ON public.page_content
    FOR SELECT
    USING (true);

-- Allow only authenticated users (admin) to update the content
CREATE POLICY "Allow authenticated users to update" ON public.page_content
    FOR UPDATE
    USING (auth.role() = 'authenticated');

-- Allow only authenticated users to insert the initial row if it doesn't exist
CREATE POLICY "Allow authenticated users to insert" ON public.page_content
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

-- Insert initial dummy data for the homepage
INSERT INTO public.page_content (id, content)
VALUES (
    'homepage',
    '{
        "hero": {
            "title": "Welcome to Pixelogik",
            "subtitle": "We create stunning visual experiences."
        },
        "statistics": {
            "title_prefix": "Trusted by ",
            "title": "government entities,\nleading brands and major events",
            "btn_text": "More About Us",
            "btn_link": "/about",
            "stat1": "100+",
            "stat1_label": "Projects",
            "stat2": "50+",
            "stat2_label": "Clients",
            "stat3": "5",
            "stat3_label": "Awards",
            "stat4": "50+",
            "stat4_label": "Creative Professionals"
        }
    }'::jsonb
) ON CONFLICT (id) DO NOTHING;
