begin;
-- Only the backend role may read these three named store settings.
create or replace function public.ghritva_payment_config()
returns jsonb
language sql
security definer
stable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets
  where name in ('RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET');
$$;
revoke all on function public.ghritva_payment_config() from public, anon, authenticated;
grant execute on function public.ghritva_payment_config() to service_role;
commit;
