/** Runs before hydration (inline in <head>) to avoid a light/dark flash. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('app_theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export function setTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem("app_theme", dark ? "dark" : "light");
}
