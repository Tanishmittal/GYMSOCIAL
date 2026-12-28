-- Add optional map URL field to events so gyms can share a Google Maps / location link alongside the text address.
alter table public.events
    add column if not exists map_url text;
