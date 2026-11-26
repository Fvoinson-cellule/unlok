ALTER TABLE public.customers
ADD COLUMN IF NOT EXISTS followed_up_at timestamp with time zone;