const RELOADED_AT_KEY = "interviewos-chunk-reload";
const RELOAD_COOLDOWN_MS = 30_000;

/**
 * Loads a page's code. After a new deploy, a tab that was already open
 * asks for files that no longer exist - reloading picks up the new
 * version. The cooldown stops a real outage from causing a reload loop.
 */
export async function lazyImport<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    const lastReload = Number(sessionStorage.getItem(RELOADED_AT_KEY) ?? 0);

    if (Date.now() - lastReload < RELOAD_COOLDOWN_MS) {
      throw error;
    }

    sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
    window.location.reload();

    // Stay pending while the browser reloads, so no error screen flashes.
    return new Promise<T>(() => {});
  }
}
