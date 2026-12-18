CREATE TABLE public.email_unsubscribes (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT email_unsubscribes_email_normalized CHECK (email = lower(btrim(email)) AND email !~ '\s' AND char_length(email) BETWEEN 5 AND 254)
);
REVOKE ALL ON public.email_unsubscribes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.email_unsubscribes TO service_role;
ALTER TABLE public.email_unsubscribes ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.email_unsubscribes IS 'Adresses désinscrites des emails de relance. Aucun accès public : lecture et écriture uniquement par le serveur.';