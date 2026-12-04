// Supabase Edge Function: aimcake-sandbox
// Webhook de Square Sandbox: verifica firma, actualiza `licenses` y registra en `payment_logs`.
// Desplegar con:  supabase functions deploy aimcake-sandbox --no-verify-jwt
//
// Secrets: SQUARE_SANDBOX_WEBHOOK_SIGNATURE_KEY, SQUARE_SANDBOX_WEBHOOK_URL
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

async function verifySquareSignature(body: string, signature: string, key: string, url: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBytes = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(url + body));
  const expected = btoa(String.fromCharCode(...new Uint8Array(sigBytes)));
  return expected === signature;
}

function extractLicenseId(note?: string): string | null {
  if (!note) return null;
  const match = note.match(/license:([0-9a-f-]{36})/i);
  return match ? match[1] : null;
}

Deno.serve(async (req) => {
  const signature = req.headers.get('x-square-hmacsha256-signature');
  const sigKey = Deno.env.get('SQUARE_SANDBOX_WEBHOOK_SIGNATURE_KEY') ?? Deno.env.get('SQUARE_WEBHOOK_SIGNATURE_KEY');
  const webhookUrl = Deno.env.get('SQUARE_SANDBOX_WEBHOOK_URL') ?? 'https://sknefafurgurmqgjzgfn.supabase.co/functions/v1/aimcake-sandbox';

  if (!signature || !sigKey) {
    return new Response('Falta firma o configuración de webhook sandbox', { status: 400 });
  }

  const body = await req.text();
  const valid = await verifySquareSignature(body, signature, sigKey, webhookUrl);
  if (!valid) {
    await admin.from('payment_logs').insert({
      provider: 'square',
      environment: 'sandbox',
      event_type: 'signature.invalid',
      status: 'rejected',
      message: 'Firma HMAC de Square Sandbox inválida',
    });
    return new Response('Firma de Square Sandbox inválida', { status: 403 });
  }

  try {
    const event = JSON.parse(body);
    const type = (event?.type as string | undefined) ?? 'unknown';
    let licenseId: string | null = null;
    let logStatus = 'received';
    let message = `Evento ${type} recibido en Sandbox`;

    if (type === 'payment.updated') {
      const payment = event?.data?.object?.payment;
      licenseId = extractLicenseId(payment?.note);
      if (licenseId && payment?.status === 'COMPLETED') {
        const periodEnd = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
        await admin
          .from('licenses')
          .update({ status: 'active', current_period_end: periodEnd, updated_at: new Date().toISOString() })
          .eq('id', licenseId);
        logStatus = 'applied';
        message = 'Pago Sandbox COMPLETED → licencia activada 30 días';
      }
    } else if (type === 'subscription.updated' || type === 'subscription.created') {
      const sub = event?.data?.object?.subscription;
      const isActive = sub?.status === 'ACTIVE';
      licenseId = extractLicenseId(sub?.note);
      if (licenseId) {
        await admin
          .from('licenses')
          .update({
            status: isActive ? 'active' : 'expired',
            current_period_end: sub?.charged_through_date
              ? new Date(sub.charged_through_date).toISOString()
              : new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', licenseId);
        logStatus = 'applied';
        message = `Suscripción Sandbox ${sub?.status} → licencia ${isActive ? 'active' : 'expired'}`;
      }
    }

    await admin.from('payment_logs').insert({
      provider: 'square',
      environment: 'sandbox',
      event_type: type,
      license_id: licenseId,
      status: logStatus,
      message,
      raw_payload: event,
    });

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error(e);
    return new Response('Error procesando webhook sandbox', { status: 500 });
  }
});
