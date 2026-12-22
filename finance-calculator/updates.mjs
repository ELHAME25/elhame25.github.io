// Apply background updates only when no calculation or client information is open.
export function installUpdates({hasInProgressCalculation}, env = globalThis) {
 const {document: doc, window: win = env} = env;
 const current = doc.documentElement.dataset.release;
 let checking = false;
 let moving = false;

 function reload(version) {
  const target = new URL(win.location.href);
  target.searchParams.set('_release', version);
  target.searchParams.set('_refresh', Date.now());
  moving = true;
  win.location.replace(target.href);
 }

 const refreshButton = doc.getElementById?.('updateApp');
 if (refreshButton) refreshButton.onclick = () => {
  if (hasInProgressCalculation() && !win.confirm('تحديث الصفحة يمسح الحسبة الحالية. متابعة التحديث؟')) return;
  reload(current);
 };

 async function check() {
  if (checking || moving || doc.visibilityState === 'hidden' || !current || hasInProgressCalculation()) return;
  checking = true;
  const controller = new AbortController();
  const timeout = env.setTimeout(() => controller.abort(), 8000);
  try {
   const url = new URL('./release.json', win.location.href);
   url.searchParams.set('_', Date.now());
   const response = await env.fetch(url, {cache: 'no-store', signal: controller.signal});
   if (!response.ok) return;
   const next = await response.json();
   if (!/^[a-zA-Z0-9._-]{1,80}$/.test(next.version) || next.version === current || hasInProgressCalculation()) return;
   reload(next.version);
  } catch {
   // Keep the calculator available if the update check fails.
  } finally {
   env.clearTimeout(timeout);
   checking = false;
  }
 }

 doc.addEventListener('visibilitychange', check);
 for (const event of ['pageshow', 'focus', 'online']) win.addEventListener(event, check);
 env.setInterval(check, 15000);
 check();
 return {check};
}
