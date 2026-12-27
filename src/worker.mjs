// The Worker in front of the static site. Before these docs, skudra.net hosted a
// WordPress blog and a forum, whose URLs search engines still request. skudra.net
// redirects to antorm.dev now, so they reach this Worker through the redirect. For
// those paths, listed in wrangler.jsonc as assets.run_worker_first, this answers
// 410 Gone with the site's 404 page, so search engines drop them sooner than after
// a 404. Every other request is served from the build without running this code.
//
// A real page under one of those paths still gets the page: the asset is fetched
// first, and only a missing one becomes a 410.
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404) {
      return response;
    }

    return new Response(response.body, {
      status: 410,
      statusText: 'Gone',
      headers: response.headers,
    });
  },
};
