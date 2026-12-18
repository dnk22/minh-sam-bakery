const key = "minhsam-cms-spa-refresh-v1";

export function isOpaqueRefreshToken(value: unknown): value is string {
  return typeof value === "string" && value.length <= 8192 && /^[^\s\u0000-\u001f\u007f]+$/.test(value);
}

/** The only store for refresh credentials; the scope is a nonsecret invalidation nonce. */
export function createTabRefreshStore(scope: () => string | null, storage = () => globalThis.sessionStorage) {
  function read() {
    const generation = scope();
    if (!generation?.startsWith("in:")) return null;
    try {
      const data: unknown = JSON.parse(storage().getItem(key) ?? "null");
      if (!data || typeof data !== "object" || !("generation" in data) || data.generation !== generation ||
          !("refreshToken" in data) || !isOpaqueRefreshToken(data.refreshToken)) return null;
      return data.refreshToken;
    } catch { return null; }
  }
  function clear() {
    try { storage().removeItem(key); return true; }
    catch { return false; }
  }
  return {
    read,
    clear,
    take() {
      const token = read();
      // A sent refresh may have succeeded even if the response is lost.
      // Never send it unless we can remove the old credential first.
      return clear() ? token : null;
    },
    replace(refreshToken: string, generation: string) {
      if (scope() !== generation || !generation.startsWith("in:") || !isOpaqueRefreshToken(refreshToken)) return false;
      try {
        storage().setItem(key, JSON.stringify({ generation, refreshToken }));
        return true;
      } catch { return false; }
    },
  };
}
