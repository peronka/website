import type { APIRoute } from 'astro';
import { localizedPath } from '../../lib/i18n';
import { RESEND_API_KEY, RESEND_FROM } from 'astro:env/server';
import { site } from '../../config';

export const prerender = false;

const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const kinds: Record<string, string> = {
  partner: 'Partnerstwo',
  sponsor: 'Sponsoring',
  media: 'Media / reklama',
  other: 'Inne',
};

export const POST: APIRoute = async ({ request, redirect, url }) => {
  const en = url.searchParams.get('lang') === 'en';
  const unavailable = en
    ? `The form is temporarily unavailable. Please email us at ${site.emails.partners}.`
    : `Formularz jest chwilowo niedostępny. Napisz do nas na ${site.emails.partners}.`;
  const json = request.headers.get('accept')?.includes('application/json');
  const fail = (status: number, error: string) => json
    ? Response.json({ error }, { status })
    : new Response(error, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const done = () => json ? Response.json({ ok: true }) : redirect(localizedPath('/wspolpraca-zgloszona/', en), 303);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, en ? 'Invalid form data.' : 'Nieprawidłowe dane formularza.');
  }
  // Honeypot: hidden from people, filled in by bots.
  if (form.get('website')) return done();

  const text = (name: string, max: number) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  };
  const name = text('name', 120);
  const organization = text('organization', 160);
  const email = text('email', 254);
  const message = text('message', 4000);
  const kind = kinds[text('kind', 20)];

  if (!name || !kind || message.length < 10) return fail(400, en ? 'Fill in your name, the type of cooperation and a message.' : 'Uzupełnij imię, rodzaj współpracy i wiadomość.');
  if (!emailPattern.test(email)) return fail(400, en ? 'Enter a valid email address.' : 'Podaj poprawny adres e-mail.');
  if (!form.get('consent')) return fail(400, en ? 'Please accept the data processing notice.' : 'Zaakceptuj informację o przetwarzaniu danych.');
  if (!RESEND_API_KEY) return fail(503, unavailable);

  // Header values must be single-line.
  const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: RESEND_FROM || 'Peronka <testy@peronka.pl>',
        to: [site.emails.partners],
        subject: oneLine(`Zgłoszenie: ${kind} — ${organization || name}`),
        text: `Rodzaj: ${kind}\nImię i nazwisko: ${name}\nOrganizacja: ${organization || '—'}\nE-mail: ${email}\n\n${message}`,
        reply_to: email,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return done();
    console.error('Partnership enquiry rejected by Resend', response.status);
  } catch {
    console.error('Partnership enquiry could not reach Resend');
  }
  return fail(502, unavailable);
};
