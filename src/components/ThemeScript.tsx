/**
 * Inline script injected into <head> to set the .dark class BEFORE first paint.
 * Prevents the "flash of wrong theme" on initial load.
 */
export default function ThemeScript() {
  const code = `(function(){try{var t=localStorage.getItem('theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var c=document.documentElement.classList;d?c.add('dark'):c.remove('dark');}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
