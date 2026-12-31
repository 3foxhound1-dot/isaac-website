import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { clubId, passwordHash } = await req.json();

    if (!clubId || !passwordHash) {
      return new Response(JSON.stringify({ success: false, error: 'Missing club ID or password verification.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Fetch the club row
    const { data: club, error: fetchErr } = await supabase
      .from('clubs')
      .select('*')
      .eq('id', clubId)
      .maybeSingle();

    if (fetchErr || !club) {
      return new Response(JSON.stringify({ success: false, error: 'Club not found in database.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Validate password credential
    const dbPassword = club.password_hash || '';
    const rawPhone = club.rep_phone || '';
    const last10Phone = rawPhone.replace(/\D/g, '').slice(-10);

    let isAuthorized = false;
    if (dbPassword) {
      isAuthorized = (dbPassword === passwordHash);
    } else if (last10Phone) {
      isAuthorized = (last10Phone === passwordHash);
    }

    if (!isAuthorized) {
      return new Response(JSON.stringify({ success: false, error: 'Password verification failed. Deletion aborted.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Storage Cleanup - Delete all uploaded assets for this club
    const filesToDelete: string[] = [];
    const username = club.username || '';

    // Helper to find files by prefix
    const folders = ['logos', 'banners', 'documents'];
    for (const folder of folders) {
      try {
        const { data: listData } = await supabase.storage
          .from('club-assets')
          .list(folder, { search: username });
        if (listData && listData.length > 0) {
          for (const item of listData) {
            if (item.name.startsWith(username)) {
              filesToDelete.push(`${folder}/${item.name}`);
            }
          }
        }
      } catch (listErr) {
        console.warn(`Error scanning ${folder} for ${username}:`, listErr);
      }
    }

    // Also extract paths from direct URLs if stored
    const urlFields = [club.logo, club.banner, club.proof_club_doc_url, club.proof_rep_doc_url, club.additional_doc_url];
    for (const url of urlFields) {
      if (typeof url === 'string' && url.includes('/club-assets/')) {
        const parts = url.split('/club-assets/');
        if (parts[1]) {
          const path = decodeURIComponent(parts[1].split('?')[0]);
          if (!filesToDelete.includes(path)) {
            filesToDelete.push(path);
          }
        }
      }
    }

    if (filesToDelete.length > 0) {
      try {
        await supabase.storage.from('club-assets').remove(filesToDelete);
      } catch (storageErr) {
        console.warn('Failed to remove some storage files:', storageErr);
      }
    }

    // 4. Delete verification records
    const emailsToDelete = [club.club_email, club.rep_email].filter(Boolean);
    if (emailsToDelete.length > 0) {
      for (const email of emailsToDelete) {
        await supabase.from('email_verifications').delete().ilike('email', email);
      }
    }

    // 5. Delete the club record from 'clubs'
    const { error: deleteErr } = await supabase
      .from('clubs')
      .delete()
      .eq('id', clubId);

    if (deleteErr) {
      return new Response(JSON.stringify({ success: false, error: deleteErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      message: `Club "${club.club_name}" and all associated onboarding records were permanently deleted.`
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: (err instanceof Error && err.message) || 'Internal server error.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
