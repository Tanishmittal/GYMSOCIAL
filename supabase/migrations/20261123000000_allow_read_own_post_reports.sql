grant select (reporter_id, post_id) on public.post_reports to authenticated;

create policy "Users can read their own report status"
    on public.post_reports for select to authenticated
    using (reporter_id = (select auth.uid()));
