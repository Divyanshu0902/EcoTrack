/**
 * Cloudflare Pages Function reverse proxy for `/api/*`.
 * Keeps session cookies (`ecotrack.sid`) strictly first-party (`SameSite=Lax; HttpOnly; Secure`)
 * by forwarding `/api/*` requests from `*.pages.dev` to the Render Express backend.
 *
 * Requires `BACKEND_ORIGIN` environment variable configured in Cloudflare Pages
 * (e.g. `https://ecotrack-api.onrender.com`, without trailing slash).
 */
export async function onRequest(context) {
  const { request, env } = context;
  const backendOrigin = (env.BACKEND_ORIGIN || '').replace(/\/$/, '');

  if (!backendOrigin) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'PROXY_MISCONFIGURED',
          message: 'BACKEND_ORIGIN is not configured on Cloudflare Pages.',
        },
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = `${backendOrigin}${incomingUrl.pathname}${incomingUrl.search}`;

  const forwardedHeaders = new Headers();
  for (const headerName of [
    'accept',
    'content-type',
    'cookie',
    'origin',
    'x-requested-with',
    'user-agent',
  ]) {
    const value = request.headers.get(headerName);
    if (value) forwardedHeaders.set(headerName, value);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  let upstreamResponse;
  try {
    upstreamResponse = await fetch(targetUrl, {
      method: request.method,
      headers: forwardedHeaders,
      body: hasBody ? request.body : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return new Response(
      JSON.stringify({
        error: {
          code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE',
          message: isTimeout
            ? 'The backend service timed out while waking up. Please try again in a few seconds.'
            : 'The backend service is temporarily unavailable. Please try again shortly.',
        },
      }),
      {
        status: isTimeout ? 504 : 502,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Preserve multiple Set-Cookie headers cleanly across the proxy boundary.
  const responseHeaders = new Headers(upstreamResponse.headers);
  if (typeof upstreamResponse.headers.getSetCookie === 'function') {
    const cookies = upstreamResponse.headers.getSetCookie();
    if (cookies.length > 0) {
      responseHeaders.delete('set-cookie');
      for (const cookie of cookies) {
        responseHeaders.append('set-cookie', cookie);
      }
    }
  }

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });
}
