-- Add multi-image carousel support to events while preserving image_url for backwards compatibility.
alter table public.events
    add column if not exists image_urls text[] not null default '{}'::text[];

update public.events
set image_urls = array[image_url]
where image_url is not null
  and image_url <> ''
  and cardinality(image_urls) = 0;
