// Supabase Edge Function: create-square-checkout
// Crea un Payment Link de Square (suscripción) vinculado al usuario y HWID.
//
// Secrets: SQUARE_ACCESS_TOKEN, SQUARE_LOCATION_ID, SQUARE_SUBSCRIPTION_PLAN_VARIATION_ID,
//          SQUARE_ENV ('sandbox' | 'production', default 'production'), CHECKOUT_SUCCESS_URL (opcional)
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'No autenticado' }, 401);

    const { hwid } = await req.json().catch(() => ({}));
    if (typeof hwid !== 'string' || !/^[0-9a-f]{64}$/.test(hwid)) {
      return json({ error: 'HWID inválido' }, 400);
    }

    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: 'Sesión inválida' }, 401);
    if (!user.email_confirmed_at) {
      return json({ error: 'Debes confirmar tu correo antes de suscribirte' }, 403);
    }

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: license } = await admin.from('licenses').select('*').eq('hwid', hwid).maybeSingle();
    if (!license || license.user_id !== user.id) {
      return json({ error: 'Dispositivo no registrado para esta cuenta' }, 403);
    }

    const accessToken = Deno.env.get('SQUARE_ACCESS_TOKEN');
    const locationId = Deno.env.get('SQUARE_LOCATION_ID');
    const planVariationId = Deno.env.get('SQUARE_SUBSCRIPTION_PLAN_VARIATION_ID');
    if (!accessToken || !locationId || !planVariationId) {
      return json({ error: 'Square no está configurado en el servidor' }, 500);
    }

    const isSandbox = Deno.env.get('SQUARE_ENV') === 'sandbox';
    const baseUrl = isSandbox
      ? 'https://connect.squareupsandbox.com'
      : 'https://connect.squareup.com';

    const res = await fetch(`${baseUrl}/v2/online-checkout/payment-links`, {
      method: 'POST',
      headers: {
        'Square-Version': '2024-10-17',
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        quick_pay: {
          name: 'AimCake Pro Suscripción',
          price_money: { amount: 999, currency: 'USD' },
          location_id: locationId,
        },
        checkout_options: {
          subscription_plan_id: planVariationId,
          redirect_url: Deno.env.get('CHECKOUT_SUCCESS_URL') ?? 'https://aimcake.app/success',
          allow_tipping: false,
        },
        pre_populated_data: {
          buyer_email: user.email,
        },
        payment_note: `license:${license.id}|user:${user.id}`,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data?.payment_link?.url) {
      console.error('Square error:', data);
      return json({ error: 'No se pudo crear el enlace de pago en Square' }, 502);
    }

    return json({ url: data.payment_link.url });
  } catch (e) {
    console.error(e);
    return json({ error: 'No se pudo crear la sesión de pago en Square' }, 500);
  }
});
