export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api/prepvoice";

export const WS_INTERVIEW_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:5001/ws/prepvoice/interview";

export const TOKEN_KEY = "prepvoice_token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (typeof window !== "undefined" && res.status === 401 && (token || data.sessionExpired)) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("prepvoice_user");
        localStorage.removeItem("prepvoice_login_at");
        window.dispatchEvent(new CustomEvent("session-expired"));
      }
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}
