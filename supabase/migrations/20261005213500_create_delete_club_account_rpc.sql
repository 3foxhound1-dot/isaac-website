-- ==============================================================================
-- Migration: 20261005213500_create_delete_club_account_rpc.sql
-- Description: Secure RPC function to allow clubs to permanently delete their account
-- and all associated onboarding data, verification records, and storage assets.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.delete_club_account(
  p_club_id uuid,
  p_password_hash text
)
RETURNS jsonb AS $$
DECLARE
  v_club public.clubs%ROWTYPE;
  v_raw_phone text;
  v_last10_phone text;
BEGIN
  -- 1. Find the club
  SELECT * INTO v_club
  FROM public.clubs
  WHERE id = p_club_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Club record not found.');
  END IF;

  -- 2. Verify authorization
  -- Check password hash if set
  IF v_club.password_hash IS NOT NULL AND v_club.password_hash <> '' THEN
    IF v_club.password_hash <> p_password_hash THEN
      RETURN jsonb_build_object('success', false, 'message', 'Incorrect password. Account deletion aborted.');
    END IF;
  ELSE
    -- Fallback phone check for legacy records
    v_raw_phone := regexp_replace(COALESCE(v_club.rep_phone, ''), '\D', '', 'g');
    v_last10_phone := right(v_raw_phone, 10);
    IF v_last10_phone <> p_password_hash THEN
      RETURN jsonb_build_object('success', false, 'message', 'Incorrect authorization credential. Account deletion aborted.');
    END IF;
  END IF;

  -- 3. Delete any storage files associated with this club
  DELETE FROM storage.objects
  WHERE bucket_id = 'club-assets'
  AND (
    name LIKE 'logos/' || v_club.username || '-%'
    OR name LIKE 'banners/' || v_club.username || '-%'
    OR name LIKE 'documents/' || v_club.username || '-%'
  );

  -- 4. Delete any verification OTP records
  DELETE FROM public.email_verifications
  WHERE lower(email) IN (lower(v_club.club_email), lower(v_club.rep_email));

  -- 5. Delete the club record from public.clubs
  DELETE FROM public.clubs
  WHERE id = p_club_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Club account and associated data have been permanently removed.',
    'username', v_club.username
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.delete_club_account(uuid, text) TO anon, authenticated;

-- Allow deleting objects from club-assets storage bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow Delete from Club Assets'
  ) THEN
    CREATE POLICY "Allow Delete from Club Assets" ON storage.objects
    FOR DELETE TO public
    USING (bucket_id = 'club-assets');
  END IF;
END $$;
