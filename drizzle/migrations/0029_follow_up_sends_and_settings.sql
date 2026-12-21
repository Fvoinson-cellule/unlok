CREATE TABLE public.follow_up_sends (
  campaign text NOT NULL,
  email text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign, email),
  CONSTRAINT follow_up_sends_email_normalized CHECK (email = lower(btrim(email)))
);
REVOKE ALL ON public.follow_up_sends FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.follow_up_sends TO service_role;
ALTER TABLE public.follow_up_sends ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.follow_up_sends IS 'Journal des emails de relance : une ligne par adresse et par campagne, posée avant l''envoi. Aucun accès public.';

CREATE TABLE public.follow_up_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  paused boolean NOT NULL DEFAULT false,
  noel_request text CHECK (noel_request IN ('test', 'envoi'))
);
INSERT INTO public.follow_up_settings (id) VALUES (1);
REVOKE ALL ON public.follow_up_settings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.follow_up_settings TO service_role;
ALTER TABLE public.follow_up_settings ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.follow_up_settings IS 'Pause des relances automatiques et demande d''envoi de Noël en cours. Aucun accès public.';