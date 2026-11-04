type TauriGlobal = {
  core: { invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> };
  event: { listen<T>(name: string, handler: (event: { payload: T }) => void): Promise<() => void> };
};
declare global {
  interface Window {
    __TAURI__?: TauriGlobal;
  }
}

export function invoke<T = unknown>(command: string, args?: Record<string, unknown>): Promise<T> {
  const api = window.__TAURI__?.core;
  if (!api) return Promise.reject(new Error("Запустите Companion как приложение Tauri."));
  return api.invoke<T>(command, args);
}

export function listen<T>(
  name: string,
  handler: (event: { payload: T }) => void,
): Promise<() => void> {
  const api = window.__TAURI__?.event;
  if (!api) return Promise.resolve(() => {});
  return api.listen(name, handler);
}
