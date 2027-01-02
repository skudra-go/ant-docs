// github-stats looks up the newest release and the stars of each repository that an
// <AppCard ... live> in the docs links to, once per build, so that the page says what
// was true when it was built and a reader's browser asks GitHub for nothing.
//
// A build never depends on it. What can't be looked up is left out, with a warning,
// and so is a number of stars too small to tell a reader anything. GitHub allows 60
// requests an hour from one address, which a CI runner shares with others, so the
// workflow passes GITHUB_TOKEN.

const fs = require('fs');
const path = require('path');

const minStars = 50;
const timeout = 5000;

// The repositories of the live cards in one page: "owner/name", from source, or from
// to for a card with no site of its own.
function repositories(mdx) {
  const found = [];

  for (const [tag] of mdx.matchAll(/^\s*<AppCard\b.*>\s*$/gm)) {
    // The attribute, not the word in another one's text.
    if (!/\slive\b/.test(tag.replace(/"[^"]*"/g, ''))) {
      continue;
    }

    const m =
      tag.match(/\ssource="https:\/\/github\.com\/([^/"]+\/[^/"]+)"/) ??
      tag.match(/\sto="https:\/\/github\.com\/([^/"]+\/[^/"]+)"/);

    if (m) {
      found.push(m[1]);
    }
  }

  return found;
}

// lookUp asks GitHub about one repository. It never throws.
async function lookUp(repository, {fetch = globalThis.fetch, token, warn = console.warn} = {}) {
  const get = async (url) => {
    try {
      const response = await fetch(`https://api.github.com/repos/${url}`, {
        headers: {
          Accept: 'application/vnd.github+json',
          ...(token && {Authorization: `Bearer ${token}`}),
        },
        signal: AbortSignal.timeout(timeout),
      });

      if (!response.ok) {
        throw new Error(`status ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      warn(`github-stats: ${url}: ${err.message}. The page is built without it.`);

      return {};
    }
  };

  const [repo, release] = await Promise.all([get(repository), get(`${repository}/releases/latest`)]);
  const out = {};

  if (repo.stargazers_count >= minStars) {
    out.stars = repo.stargazers_count;
  }

  if (release.tag_name) {
    out.release = release.tag_name;
  }

  return out;
}

module.exports = function githubStats({siteDir}) {
  const docs = path.join(siteDir, 'docs');

  return {
    name: 'github-stats',

    async loadContent() {
      const live = fs
        .readdirSync(docs, {recursive: true})
        .filter((file) => file.endsWith('.mdx'))
        .flatMap((file) => repositories(fs.readFileSync(path.join(docs, file), 'utf8')));
      const names = [...new Set(live)];
      const found = await Promise.all(names.map((name) => lookUp(name, {token: process.env.GITHUB_TOKEN})));

      return {repos: Object.fromEntries(names.map((name, i) => [name, found[i]]))};
    },

    async contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
};

module.exports.repositories = repositories;
module.exports.lookUp = lookUp;
