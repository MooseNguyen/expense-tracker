/** Returns `path` only if it is a same-origin relative path; prevents open redirects. */
export function safeRedirectPath(path: string | null | undefined, fallback = "/") {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) {
    return fallback;
  }
  return path;
}
