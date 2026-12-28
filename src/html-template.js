// The HTML around each page of a build: Docusaurus's own template, with the scripts
// started after the page is first drawn. Docusaurus defers them, which only waits for
// the HTML. When they arrive together with the stylesheet, the browser may run all of
// them before it draws anything, though the HTML already holds the whole page.

const template = require('@docusaurus/core/lib/ssg/ssgTemplate.html').default;

// swap fails the build when an upgrade of Docusaurus changes what is replaced here.
function swap(text, from, to) {
  if (text.split(from).length !== 2) {
    throw new Error(`src/html-template.js: Docusaurus's template no longer has ${from}`);
  }

  return text.replace(from, () => to);
}

// The scripts still download at once. A tab in the background draws nothing until it
// is opened, so the timer starts them there. They run in the order they are listed.
const start = `<script>
      (function (sources) {
        function run() {
          sources.splice(0).forEach(function (source) {
            var script = document.createElement('script');

            script.src = source;
            script.async = false;
            document.body.appendChild(script);
          });
        }

        requestAnimationFrame(function () {
          setTimeout(run);
        });
        setTimeout(run, 1000);
      })(<%~ JSON.stringify(it.scripts.map((script) => it.baseUrl + script)) %>);
    </script>`;

module.exports = swap(
  swap(
    template,
    '<script src="<%= it.baseUrl %><%= script %>" defer></script>',
    '<link rel="preload" href="<%= it.baseUrl %><%= script %>" as="script" />',
  ),
  '<%~ it.postBodyTags %>',
  `<%~ it.postBodyTags %>\n    ${start}`,
);
