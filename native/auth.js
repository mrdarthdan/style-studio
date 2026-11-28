// native/auth.js — iPhone/iPad app only (added to the page by scripts/build-www.mjs).
// Sign-in that works inside the app:
//  • Sign in with Apple: Apple's own sheet, then Supabase signInWithIdToken.
//  • Continue with Google: opens Google in an in-app Safari sheet (Google refuses sign-in
//    inside app web views), which comes back to the app through com.crowder.stylestudio://auth.
//  • Email confirmation links also come back to the app through the same address.
// Supabase settings this needs (Authentication):
//  • Providers → Apple: enabled, Client IDs include com.crowder.stylestudio
//  • URL Configuration → Redirect URLs include com.crowder.stylestudio://auth
(function () {
  const Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;

  const APP_ID = 'com.crowder.stylestudio';
  const RETURN_URL = APP_ID + '://auth';
  window.SS_AUTH_REDIRECT = RETURN_URL; // core.js uses this for sign-up confirmation emails

  const plugin = (name) => {
    for (const k of Object.keys(window)) {
      if (/^capacitor/i.test(k) && window[k] && window[k][name]) return window[k][name];
    }
    return Cap.registerPlugin(name);
  };
  const Browser = plugin('Browser');
  const App = plugin('App');
  const AppleSignIn = plugin('SignInWithApple');

  const client = () => (typeof sb !== 'undefined' ? sb : null); // core.js's Supabase client
  const say = (text) => { const m = document.getElementById('aMsg'); if (m) { m.className = 'amsg'; m.textContent = text; } };
  const done = () => {
    const m = document.getElementById('authModal');
    if (m) m.classList.remove('on');
  };

  // ---- coming back to the app (Google, email confirmation) ----
  async function handleReturn(url) {
    if (!url || !url.startsWith(RETURN_URL)) return;
    try { await Browser.close(); } catch (e) { /* already closed */ }
    const s = client(); if (!s) return;
    const u = new URL(url.replace(/^[^:]+:\/\//, 'https://app/'));
    const frag = new URLSearchParams(u.hash.slice(1));
    const err = frag.get('error_description') || u.searchParams.get('error_description');
    if (err) { say(err.replace(/\+/g, ' ')); return; }
    try {
      if (frag.get('access_token')) {
        const { error } = await s.auth.setSession({ access_token: frag.get('access_token'), refresh_token: frag.get('refresh_token') });
        if (error) throw error;
      } else if (u.searchParams.get('code')) {
        const { error } = await s.auth.exchangeCodeForSession(u.searchParams.get('code'));
        if (error) throw error;
      } else return;
      done();
    } catch (e) { say('Sign-in didn\'t finish: ' + (e.message || e)); }
  }
  App.addListener('appUrlOpen', (ev) => handleReturn(ev.url));
  App.getLaunchUrl().then((r) => r && handleReturn(r.url)).catch(() => {});

  // ---- Google ----
  async function google(ev) {
    ev.preventDefault(); ev.stopImmediatePropagation();
    const s = client(); if (!s) return;
    say('');
    const { data, error } = await s.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: RETURN_URL, skipBrowserRedirect: true },
    });
    if (error) { say(error.message); return; }
    await Browser.open({ url: data.url });
  }

  // ---- Apple ----
  const randomNonce = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
  const sha256 = async (text) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (b) => b.toString(16).padStart(2, '0')).join('');
  async function apple(ev) {
    ev.preventDefault();
    const s = client(); if (!s) return;
    say('');
    try {
      const nonce = randomNonce();
      const res = await AppleSignIn.authorize({
        clientId: APP_ID,
        redirectURI: 'https://htkbjbfjipbrzidnafrs.supabase.co/auth/v1/callback',
        scopes: 'email name',
        state: randomNonce().slice(0, 16),
        nonce: await sha256(nonce),
      });
      const token = res && res.response && res.response.identityToken;
      if (!token) throw new Error('Apple didn\'t send a sign-in token.');
      const { error } = await s.auth.signInWithIdToken({ provider: 'apple', token, nonce });
      if (error) throw error;
      done();
    } catch (e) {
      const m = String((e && e.message) || e);
      if (/cancel|1001/i.test(m)) return; // closed the Apple sheet
      say('Sign in with Apple didn\'t work: ' + m);
    }
  }

  // ---- buttons ----
  const g = document.getElementById('gBtn');
  if (g) {
    g.addEventListener('click', google, true); // runs before core.js's web-only handler
    const a = document.createElement('button');
    a.type = 'button'; a.id = 'appleBtn'; a.className = 'applebtn';
    a.innerHTML = '<svg viewBox="0 0 14 17" width="15" height="18" aria-hidden="true"><path fill="currentColor" d="M11.6 9c0-2 1.7-3 1.8-3.1-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.2.8-.6 0-1.7-.8-2.8-.7C3 4.4 1.7 5.2 1 6.5c-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.5 2.2 2.6 2.1 1 0 1.4-.7 2.7-.7s1.6.7 2.7.7c1.1 0 1.8-1 2.5-2.1.8-1.2 1.1-2.3 1.1-2.4 0 0-2.1-.8-2.1-3.6zM9.6 3c.6-.7 1-1.7.9-2.7-.8 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6.9.1 1.9-.5 2.5-1.2z"/></svg> Sign in with Apple';
    a.addEventListener('click', apple);
    g.parentNode.insertBefore(a, g);
  }
})();
