// Cloudflare Pages Function: API credentials must be configured in both Production and Preview environments.
const ALLOWED_ACTIONS = new Set(['products', 'categories', 'packages', 'settings', 'homeintro', 'brands', 'submitorder', 'uploadpaymentslip']);

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const action = url.pathname.split('/').filter(Boolean).pop().toLowerCase();

  if (!ALLOWED_ACTIONS.has(action)) {
    return json({ success: false, error: 'Unknown API endpoint.' }, 404);
  }

  if (!env.APPS_SCRIPT_URL || !env.SBC_API_SECRET) {
    return json({ success: false, error: 'Shop server is not configured yet.' }, 500);
  }

  try {
    let upstream;
    if (request.method === 'GET' && ['products', 'categories', 'packages', 'settings', 'homeintro', 'brands'].includes(action)) {
      const target = new URL(env.APPS_SCRIPT_URL);
      target.searchParams.set('api', '1');
      target.searchParams.set('action', action);
      target.searchParams.set('key', env.SBC_API_SECRET);
      upstream = await fetch(target.toString(), { method: 'GET', redirect: 'follow' });
    } else if (request.method === 'POST' && ['submitorder', 'uploadpaymentslip'].includes(action)) {
      const payload = await request.json();
      const body = {
        api: '1',
        key: env.SBC_API_SECRET,
        action,
        ...(action === 'submitorder' ? { orderData: payload.orderData } : {
          fileData: payload.fileData,
          orderId: payload.orderId
        })
      };
      upstream = await fetch(env.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'follow'
      });
    } else {
      return json({ success: false, error: 'Method not allowed.' }, 405);
    }

    const responseText = await upstream.text();
    let payload;
    try {
      payload = JSON.parse(responseText);
    } catch (parseError) {
      // Apps Script can return an HTML error/login page instead of JSON.
      // Keep the storefront API contract readable so the real upstream issue
      // is reported instead of a generic JSON parsing failure.
      return json({
        success: false,
        error: upstream.ok
          ? 'The shop data service returned an invalid response. Please check the Apps Script web app deployment and access settings.'
          : 'The shop data service could not complete the request (HTTP ' + upstream.status + '). Please check the Apps Script web app deployment and access settings.'
      }, 502);
    }

    return new Response(JSON.stringify(payload), {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  } catch (error) {
    return json({ success: false, error: error.message || 'Shop server request failed.' }, 502);
  }
}

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}
