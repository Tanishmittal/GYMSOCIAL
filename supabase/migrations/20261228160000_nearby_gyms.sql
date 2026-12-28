-- Rank the full gym catalogue before limiting results.
create or replace function public.nearby_gyms(p_lat double precision, p_lng double precision, p_limit integer default 8)
returns setof public.gyms
language sql stable
as $$
    select g.*
    from public.gyms g
    order by
        case when g.latitude is not null and g.longitude is not null then
            power(sin(radians(g.latitude - p_lat) / 2), 2)
            + cos(radians(p_lat)) * cos(radians(g.latitude))
              * power(sin(radians(g.longitude - p_lng) / 2), 2)
        end asc nulls last,
        g.rating desc nulls last,
        g.id
    limit greatest(1, least(coalesce(p_limit, 8), 100))
$$;
