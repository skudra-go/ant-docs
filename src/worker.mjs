// The Worker behind the static site. Cloudflare answers a request for a file of the
// build without running this code; only what the build doesn't have arrives here, and
// gets the site's 404 page.
//
// The answer is no-store. During a deploy some places already serve the new pages and
// others don't have their scripts yet. The rule for /assets in static/_headers would
// also apply to a 404 that Cloudflare sends by itself, and a browser that got one would
// keep it for a year: the page would stay broken for that reader after the deploy. For
// the same reason wrangler.jsonc sets no not_found_handling.

// Before these docs, skudra.net hosted a WordPress blog and a forum, whose URLs search
// engines still request. skudra.net redirects to antorm.dev now, so they arrive here.
// They are answered with 410 Gone, so search engines drop them sooner than after a 404.
// The list holds the paths in the Wayback Machine's captures, and WordPress's own (tags,
// paging, comments, and the sitemaps its SEO plugins write). "/vb/*" is every path below
// /vb, not /vb itself.
const gone = [
  '/2014/*',
  '/2015/*',
  '/2016/*',
  '/2017/*',
  '/2018/*',
  '/2019/*',
  '/threads/*',
  '/tag/*',
  '/tags/*',
  '/advstats/*',
  '/vb',
  '/vb/*',
  '/account',
  '/account/*',
  '/user',
  '/user/*',
  '/author/*',
  '/category/*',
  '/page/*',
  '/comments/*',
  '/feed',
  '/feed/*',
  '/sitemap_index.xml',
  '/post-sitemap.xml',
  '/page-sitemap.xml',
  '/category-sitemap.xml',
  '/post_tag-sitemap.xml',
  '/author-sitemap.xml',
  '/wp-admin',
  '/wp-admin/*',
  '/wp-content/*',
  '/wp-includes/*',
  '/wp-json',
  '/wp-json/*',
  '/wp-login.php',
  '/xmlrpc.php',
  '/admin.php',
  '/administrator',
  '/administrator/*',
  '/toolbar.php',
];

function isGone(pathname) {
  return gone.some((path) => (path.endsWith('*') ? pathname.startsWith(path.slice(0, -1)) : pathname === path));
}

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    // A request of its own, since If-None-Match or Range would change the answer.
    const page = await env.ASSETS.fetch(new URL('/404', request.url));

    return new Response(request.method === 'HEAD' ? null : page.body, {
      status: isGone(pathname) ? 410 : 404,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'text/html; charset=utf-8',
      },
    });
  },
};
