begin;

-- Keep the original writers for enrollment and the checked entry point only.
revoke execute on function public.record_gym_membership_payment(uuid,numeric,text,text,text)
    from public, anon, authenticated;
revoke execute on function public.record_gym_term_payment(uuid,numeric,text,text,text)
    from public, anon, authenticated;

create or replace function public.record_gym_payment(
    p_membership_id uuid, p_term_id uuid, p_amount numeric, p_payment_method text,
    p_notes text, p_request_key text, p_expected_balance numeric, p_currency text
) returns void language plpgsql security definer set search_path = '' as $$
declare
    member public.gym_members%rowtype;
    previous public.gym_membership_payments%rowtype;
    due numeric;
    denomination text;
    previous_note text;
begin
    -- Serialize with other payments, cancellations and subscription changes.
    select m.* into member from public.gym_members m join public.gyms g on g.id = m.gym_id
        where m.id = p_membership_id and g.owner_id = auth.uid() for update of m;
    if not found then raise exception 'Membership unavailable'; end if;

    -- A lost response is safe to retry even if the original payment cleared the balance.
    select * into previous from public.gym_membership_payments
        where membership_id = member.id and request_key = p_request_key;
    if found then
        select notes into previous_note from public.gym_membership_payment_notes where payment_id = previous.id;
        if row(previous.term_id, previous.amount, previous.payment_method, previous.currency, previous_note)
            is distinct from row(p_term_id, p_amount, p_payment_method, p_currency, nullif(btrim(p_notes), '')) then
            raise exception 'This receipt was already used for a different payment. Check payment history.';
        end if;
        return;
    end if;

    if p_term_id is null then
        select coalesce(d.billed_amount, round(member.plan_price::numeric, 2), 0) - coalesce(d.amount_paid, 0)
            into due from public.gym_membership_details d where d.membership_id = member.id;
        if not found then due := coalesce(round(member.plan_price::numeric, 2), 0); end if;
        denomination := coalesce(member.plan_currency, '$');
    else
        select t.price - t.amount_paid, t.currency into due, denomination
            from public.gym_membership_terms t
            where t.id = p_term_id and t.membership_id = member.id and t.cancelled_at is null for update;
        if not found then raise exception 'Membership term unavailable'; end if;
    end if;
    if p_expected_balance is distinct from due or p_currency is distinct from denomination then
        raise exception 'The balance changed. Review the latest payment history before recording another payment.'
            using errcode = 'GS001';
    end if;
    if p_amount > due then raise exception 'Payment exceeds the remaining balance.'; end if;
    if p_term_id is null then
        perform public.record_gym_membership_payment(member.id, p_amount, p_payment_method, p_notes, p_request_key);
    else
        perform public.record_gym_term_payment(p_term_id, p_amount, p_payment_method, p_notes, p_request_key);
    end if;
end $$;
revoke all on function public.record_gym_payment(uuid,uuid,numeric,text,text,text,numeric,text) from public, anon;
grant execute on function public.record_gym_payment(uuid,uuid,numeric,text,text,text,numeric,text) to authenticated;
commit;
