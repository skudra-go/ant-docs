// indexnow tells Bing, Yandex and the other search engines that take part in
// IndexNow (https://www.indexnow.org) which pages a deploy changed. Google isn't
// one of them: it reads the sitemap.
//
//   node tools/indexnow.mjs old-sitemap.xml build/sitemap.xml
//
// The first file is the live site's sitemap from before the deploy. A page is
// submitted when it is new, gone, or has another <lastmod>.

import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

// Not a secret. It proves that the sender owns the site, because static/ serves
// it at /<key>.txt.
export const key = 'cc82668513eb44e9962d844854457110';

// entries maps each page of a sitemap to its <lastmod>.
export function entries(xml) {
  const found = new Map();

  for (const [, url] of xml.matchAll(/<url>(.*?)<\/url>/gs)) {
    const loc = url.match(/<loc>(.*?)<\/loc>/s)?.[1].trim();

    if (loc) {
      found.set(loc, url.match(/<lastmod>(.*?)<\/lastmod>/s)?.[1].trim() ?? '');
    }
  }

  return found;
}

// changed lists the pages that differ between two sitemaps. With no pages in the
// old one there is nothing to compare with, so it lists none rather than all.
export function changed(before, after) {
  const old = entries(before);
  const now = entries(after);

  if (old.size === 0) {
    return [];
  }

  return [
    ...[...now].filter(([loc, date]) => old.get(loc) !== date).map(([loc]) => loc),
    ...[...old.keys()].filter((loc) => !now.has(loc)),
  ];
}

async function main(before, after) {
  const urls = changed(readFileSync(before, 'utf8'), readFileSync(after, 'utf8'));

  if (urls.length === 0) {
    console.log('indexnow: no page changed');

    return;
  }

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: {'Content-Type': 'application/json; charset=utf-8'},
    body: JSON.stringify({host: new URL(urls[0]).host, key, urlList: urls}),
  });

  console.log(`indexnow: ${response.status} for ${urls.length} pages`);
  console.log(urls.join('\n'));

  // 202 means that the key is still to be checked.
  if (response.status !== 200 && response.status !== 202) {
    console.error(await response.text());
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 4) {
    console.error('usage: node tools/indexnow.mjs old-sitemap.xml build/sitemap.xml');
    process.exit(1);
  }

  await main(process.argv[2], process.argv[3]);
}
