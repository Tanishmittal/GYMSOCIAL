alter table public.posts
    add column tagged_people jsonb not null default '[]'::jsonb
    check (jsonb_typeof(tagged_people) = 'array' and jsonb_array_length(tagged_people) <= 10);
