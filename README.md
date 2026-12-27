# ant-docs

The documentation site for [ant](https://github.com/skudra-go/ant), built with [Docusaurus](https://docusaurus.io).

## Running it

```sh
npm install
npm start           # the site, with live reload, at localhost:3000
npm run check       # check every Go sample, then build
```

Search only works in a production build: `npm run build && npm run serve`. A build keeps its generated files apart from the dev server's, so it is safe to run beside `npm start`. If the dev server ever reports an empty JSON file or a failed chunk, or keeps showing something you changed, reload the page, and `npm run clear` if it stays. Two dev servers at once share webpack's cache in `node_modules/.cache`, so start a second one with `DOCUSAURUS_NO_PERSISTENT_CACHE=true`.

The sample check needs Go 1.27. It checks against the ant release that `tools/doccheck/go.mod` requires, downloaded like any other module, so the docs describe what users get.

`DOCS_URL` and `DOCS_BASE_URL` set where the site is hosted when building it. The default is `https://antorm.dev`.

## Deploying

The site is published to [antorm.dev](https://antorm.dev) as a Cloudflare Worker that serves the static build, configured in `wrangler.jsonc`. skudra.net, its first address, and antorm.com redirect to antorm.dev through Cloudflare redirect rules, and `wrangler.jsonc` lists skudra.net so that its redirect keeps working.

```sh
npm run preview     # build, then serve it locally the way Cloudflare will
npx wrangler login  # once, in a browser
npm run deploy      # build, then publish
```

A push to `main` deploys by itself (`.github/workflows/deploy.yml`), once the samples check and the site builds. That needs two repository secrets: `CLOUDFLARE_API_TOKEN`, made from the "Edit Cloudflare Workers" token template, and `CLOUDFLARE_ACCOUNT_ID`. Pull requests run the same check without deploying.

## Writing a page

Each page lives in `docs/` and is listed in `sidebars.js`. Keep to one shape: a sentence on what the thing is, a sample, and a sentence on anything surprising.

### The spotlight

Comments mark what a block is about. Everything else in the block steps back into shadow until it is hovered, and the comments never reach the page.

````md
```go
user, err := db.Users.Find(ctx, id)

// spot-next-line
user.Age++

// spot-start
err = db.SaveChanges(ctx)
// spot-end
```
````

Use `--` in place of `//` in SQL. If every line would be lit, leave the comments out.

### Before and after

The home page sets other libraries beside ant. A `marks` fence underlines part of a line: `⟦-:text⟧` is a problem, in a wavy line, and `⟦+:text⟧` is the fix. A sentence after each block says what it means, and the bullets in `Ant` say what is different.

Be fair to the other library. Use code from its own documentation, run it if you can, and say what it does well.

````md
<Pain>
<Compare>
<Others>
<Lib>

```go marks no-check title="GORM"
db.Where(⟦-:"age <= ?"⟧, 18)
```

The compiler sees a string.

</Lib>
</Others>
<Ant>

```go marks title="ant"
db.Users.Where(ant.Lte(⟦+:&Users.Age⟧, 18))
```

- A typo does not build.

</Ant>
</Compare>
</Pain>
````

### Linking to tests

End a feature page with `<Tests path="querying" />`, which links to the tests behind it, as of the release.

### Links to the API

The first mention of an API name on a page, in backticks, becomes a link to its entry on pkg.go.dev, with its declaration and the first sentence of its doc comment shown on hover. Nothing needs marking up: `ant.Open`, `migrate.Config`, `db.SaveChanges`, `b.HasMany`, `db.Users.Find`, and `Table.Where` are all recognised, and so is a bare method name like `Include` when it can only mean one thing. Mentions inside `Others` and `Lib` are left alone, and inside `Pain` only names written with their package are linked, because the other libraries have methods with the same names. A page with `api_links: qualified` in its front matter, such as a guide that sets GORM's calls beside ant's, gets the `Pain` rule throughout.

A mention like `ant.Foo` of a name that doesn't exist fails the build.

The names come from `src/remark/api.json`, which `npm run api` writes from the release's source.

### Markdown for AI assistants

A build also writes the docs as Markdown, in the [llms.txt](https://llmstxt.org) format: `/llms.txt` is an index in sidebar order, `/llms-full.txt` holds every page, and each page has a `.md` copy beside its HTML. `src/plugins/llms.js` makes them from the MDX source, and `src/plugins/llms-intro.md` is the text both files open with: the rules an assistant gets wrong when it guesses from other ORMs. Keep it in step with ant's skill, `skills/ant/SKILL.md` in the ant repo.

A component the plugin doesn't know fails the build. Add a new one to `llms.js`: a widget that only illustrates the prose goes in `widgets`, and a wrapper whose content should stay goes in `wrappers`. `npm test` runs the plugin's tests.

## How samples are checked

`npm run check:samples` type-checks every Go fence against the ant release, and fails on anything that does not compile or is not gofmt-formatted. `npm run fix:samples` formats them first, keeping the spot comments. It lives in `tools/doccheck`.

A sample can be declarations, statements, both in that order, or a whole file. Each one sees:

- the shared `User`, `Post`, `AppDB`, `U`, `P`, `ctx`, `db`, and a few others, from `tools/doccheck/cmd/doccheck/prelude.txt`
- whatever the page declared so far, with a later declaration replacing an earlier one
- anything declared further down the page, unless the prelude already defines it
- the usual imports, so samples need not repeat them

A page that declares its own context gets `db` as that type. Setup a reader does not need can go in a fence inside an MDX comment, which is checked but not shown:

````md
{/*
```go
type PageDB struct {
	ant.Context
	Orders ant.Table[Order]
}
```
*/}
````

Flags go in the fence's info string:

| Flag | Means |
| --- | --- |
| `no-check` | Skip this sample, as for code from another library |
| `compile-fail` | This sample must not compile |
| `keep-db` | A context declared here does not change what `db` is |

## A new ant release

1. `npm run bump vX.Y.Z` points doccheck and the [playground](https://antorm.dev/playground) at the release, runs `npm run api`, so links and hover cards match it, and records the playground's SQL again. Read the diff of `src/components/Playground/recorded.json`: it is the SQL that the release changed. The build refuses to run while `api.json` is for another version.
2. `npm run check`, and fix what the release changed.
3. Update the announcement bar in `docusaurus.config.js` and the list in `docs/reference/compatibility.mdx`.
4. Check that ant's skill still holds: `go run ./cmd/doccheck "$(go list -m -f '{{.Dir}}' github.com/skudra-go/ant)/skills"` from `tools/doccheck`, for a release that carries one.

To check the docs against ant changes that aren't released yet, point doccheck at a local copy with a workspace, which git ignores:

```sh
cd tools/doccheck
go work init . ../../../ant
```

Delete `go.work` when the release is out.
