// Site-wide settings. While appStoreUrl is empty (before launch) the hero and CTA
// show the "Powiadom mnie" signup form instead of the App Store badge.
const appStoreId = '6779992047';
const androidVersion = '0.5.1';

export const featuredStation = { id: '33605', name: 'Warszawa Centralna' } as const;

export const site = {
  name: 'Peronka',
  tagline: 'Odjazdy i opóźnienia na żywo',
  description:
    'Odjazdy, przyjazdy, perony i opóźnienia pociągów ze stacji w całej Polsce — na żywo, z oficjalnych danych PKP PLK. Bez konta, za darmo.',
  // Drives the Safari Smart App Banner (apple-itunes-app meta in Base.astro).
  appStoreId,
  appClipBundleId: 'pl.peronka.app.Clip',
  appStoreUrl: `https://apps.apple.com/pl/app/peronka/id${appStoreId}`,
  androidVersion,
  androidDownloadUrl: `https://github.com/peronka/website/releases/download/android-v${androidVersion}/peronka-${androidVersion}.apk`,
  // GA4 web stream; gtag.js loads only after consent in CookieConsent.astro.
  gaId: 'G-JH5GFFHNZ2',
  // Override with PUBLIC_STATUS_API_BASE (e.g. http://localhost:8080) to
  // point the departures board and status page at a local backend.
  apiBase: import.meta.env.PUBLIC_STATUS_API_BASE ?? 'https://api.peronka.pl',
  disclaimer: 'Aplikacja niezależna — niepowiązana z PKP PLK S.A.',
  owner: {
    name: 'Chlebowski.it Filip Chlebowski',
    nip: '9522266552',
    url: 'https://chlebowski.it',
  },
  emails: {
    main: 'kontakt@peronka.pl',
    bugs: 'kontakt@peronka.pl',
    feedback: 'kontakt@peronka.pl',
    privacy: 'kontakt@peronka.pl',
    partners: 'kontakt@peronka.pl',
  },
  social: {
    instagram: 'https://www.instagram.com/peronka.pl/',
    facebook: 'https://www.facebook.com/profile.php?id=61597327560529',
  },
} as const;

// Mirrors backend/internal/status/types.go so the status page has a
// meaningful skeleton before /api/status responds.
export const statusComponents = [
  { key: 'api_schedule', name: 'API rozkładu', description: 'Endpoint api.peronka.app/v1 — pobieranie odjazdów i przyjazdów.' },
  { key: 'pdp_opendata', name: 'Dane PKP PLK OpenData', description: 'Źródło rozkładu i opóźnień — pdp-api.plk-sa.pl.' },
  { key: 'push', name: 'Powiadomienia push', description: 'Dostarczanie powiadomień o opóźnieniach i zmianach peronu.' },
  { key: 'ios_app', name: 'Aplikacja iOS', description: 'Aplikacja mobilna w App Store.' },
  { key: 'website', name: 'Strona peronka.pl', description: 'Strona publiczna i landing page.' },
] as const;

export const nav = [
  { href: '/#aplikacja', label: 'Aplikacja', english: 'App' },
  { href: '/#widzety', label: 'Widżety', english: 'Widgets' },
  { href: '/#dane', label: 'Dane', english: 'Data' },
  { href: '/partnerzy/', label: 'Partnerzy', english: 'Partners' },
  { href: '/status/', label: 'Status', english: 'Status' },
] as const;
