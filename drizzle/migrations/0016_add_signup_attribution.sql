ALTER TABLE public.user_profiles
  ADD COLUMN signup_utm_source text,
  ADD COLUMN signup_utm_medium text,
  ADD COLUMN signup_utm_campaign text,
  ADD COLUMN signup_utm_content text,
  ADD COLUMN signup_fbclid text,
  ADD COLUMN signup_created_at timestamptz,
  ADD COLUMN signup_event_id uuid,
  ADD COLUMN signup_event_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN signup_event_sent_at timestamptz,
  ADD COLUMN signup_consent_granted_at timestamptz;

COMMENT ON COLUMN public.user_profiles.signup_utm_content IS 'Campaign ad/content identifier captured from the signup landing URL.';
COMMENT ON COLUMN public.user_profiles.signup_event_id IS 'Stable CompleteRegistration deduplication ID shared by browser and server.';
COMMENT ON COLUMN public.user_profiles.signup_event_status IS 'Internal signup measurement state: pending, sent, or consent_blocked.';

CREATE OR REPLACE FUNCTION public.protect_signup_attribution()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF COALESCE(current_setting('request.jwt.claim.role', true), '') = 'authenticated' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.signup_utm_source IS NOT NULL OR NEW.signup_utm_medium IS NOT NULL
        OR NEW.signup_utm_campaign IS NOT NULL OR NEW.signup_utm_content IS NOT NULL
        OR NEW.signup_fbclid IS NOT NULL OR NEW.signup_created_at IS NOT NULL
        OR NEW.signup_event_id IS NOT NULL OR NEW.signup_event_status IS DISTINCT FROM 'pending'
        OR NEW.signup_event_sent_at IS NOT NULL OR NEW.signup_consent_granted_at IS NOT NULL THEN
        RAISE EXCEPTION 'Signup attribution is server-managed';
      END IF;
    ELSIF NEW.signup_utm_source IS DISTINCT FROM OLD.signup_utm_source
      OR NEW.signup_utm_medium IS DISTINCT FROM OLD.signup_utm_medium
      OR NEW.signup_utm_campaign IS DISTINCT FROM OLD.signup_utm_campaign
      OR NEW.signup_utm_content IS DISTINCT FROM OLD.signup_utm_content
      OR NEW.signup_fbclid IS DISTINCT FROM OLD.signup_fbclid
      OR NEW.signup_created_at IS DISTINCT FROM OLD.signup_created_at
      OR NEW.signup_event_id IS DISTINCT FROM OLD.signup_event_id
      OR NEW.signup_event_status IS DISTINCT FROM OLD.signup_event_status
      OR NEW.signup_event_sent_at IS DISTINCT FROM OLD.signup_event_sent_at
      OR NEW.signup_consent_granted_granted_at IS DISTINCT FROM OLD.signup_consent_granted_at THEN
      RAISE EXCEPTION 'Signup attribution is server-managed';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER protect_signup_attribution_fields
BEFORE INSERT OR UPDATE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_signup_attribution();