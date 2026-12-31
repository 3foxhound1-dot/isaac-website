import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { to, subject, html, text } = await req.json();
    const apiKey = Deno.env.get('RESEND_API_KEY');

    if (!to || !subject) {
      return new Response(JSON.stringify({ success: false, error: 'Missing "to" or "subject"' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const recipients = Array.isArray(to) ? to : [to];

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'ISAAC Network <onboarding@resend.dev>',
        to: recipients,
        subject,
        html,
        text,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      const errorMsg = data?.message || data?.error || 'Email dispatch failed';
      const isSandbox = res.status === 403 || (typeof errorMsg === 'string' && (errorMsg.includes('testing emails') || errorMsg.includes('verify a domain')));
      return new Response(JSON.stringify({
        success: false,
        isSandboxRestriction: isSandbox,
        error: errorMsg,
        status: res.status,
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true, data }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err instanceof Error ? err.message : String(err) }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
