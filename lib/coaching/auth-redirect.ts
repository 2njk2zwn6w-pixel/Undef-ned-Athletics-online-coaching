/** Host-independent auth redirects. Behind a reverse proxy, Request.url can
 * contain localhost rather than the public host. A relative Location preserves
 * the user's actual HTTPS origin without trusting Host or forwarded headers.
 */
const targets = [
  "/login?confirmation=invalid",
  "/login?confirmation=failed",
  "/login?recovery=failed",
  "/reset-password",
  "/dashboard",
] as const;
type AuthRedirectTarget = typeof targets[number];
export function authRedirect(target: AuthRedirectTarget): Response {
  if (!(targets as readonly string[]).includes(target)) throw new Error("Invalid auth redirect destination");
  return new Response(null, {
    status: 303,
    headers: {
      Location: target,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
