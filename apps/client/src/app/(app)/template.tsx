/**
 * A template, not a layout: Next re-mounts it on every navigation between sections of the app,
 * so each arriving page plays one short fade-and-rise (`animate-page-in`). Enter only; nothing
 * waits for the old page to leave, and the sidebar, topbar and scroll container (all in the
 * layout) stay mounted. `h-full` keeps the full-bleed tool pages at the height of `main`.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in h-full">{children}</div>;
}
