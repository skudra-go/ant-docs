// small-prism puts src/prism.js in the place of prism-react-renderer, the package the
// classic theme and this site highlight code with. That package carries its own copy
// of Prism with 17 grammars, JSX, Kotlin and Rust among them, and a browser builds
// them all before a page responds. The site needs only Go and the languages listed
// in docusaurus.config.js.

const path = require('path');

module.exports = function smallPrism() {
  return {
    name: 'small-prism',

    configureWebpack() {
      return {
        resolve: {
          alias: {'prism-react-renderer$': path.resolve(__dirname, '../prism.js')},
        },
      };
    },
  };
};
