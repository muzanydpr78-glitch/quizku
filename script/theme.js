
/* UI labels only; user data and protocol values are not translated. */
var qzT = (text) => globalThis.QuizKuI18n?.t(text) ?? text;
/* Safe early theme initialization, before first paint. */
(() => {
  const key = 'quizku-theme';
  function read() { try { return localStorage.getItem(key); } catch { return null; } }
  function system() { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function apply(mode) {
    document.documentElement.dataset.theme = mode;
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(mode === 'dark'));
      btn.setAttribute('aria-label', mode === 'dark' ? qzT('Aktifkan tema terang') : qzT('Aktifkan tema gelap'));
      btn.title = btn.getAttribute('aria-label');
    });
  }
  const saved = read();
  apply(saved === 'dark' || saved === 'light' ? saved : system());
  document.addEventListener('DOMContentLoaded', () => {
    apply(document.documentElement.dataset.theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, next); } catch {}
      apply(next);
    }));
  });
  addEventListener('storage', e => { if (e.key === key) apply(e.newValue === 'dark' || e.newValue === 'light' ? e.newValue : system()); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!read()) apply(system()); });
  // Tailwind Play CDN is for local development only; core CSS works without it.
  if (['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
    const tw = document.createElement('script');
    tw.src = 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4';
    tw.async = true;
    document.head.append(tw);
  }
})();
