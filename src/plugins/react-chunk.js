// react-chunk builds React as a script of its own, which runs before main.js. React
// is a third of what every page has to run before it responds. In two scripts the
// browser can handle a tap between them, and a deploy that leaves React as it was
// leaves it in the reader's cache.

module.exports = function reactChunk() {
  return {
    name: 'react-chunk',

    configureWebpack(config, isServer) {
      if (isServer || config.mode !== 'production') {
        return {};
      }

      return {
        mergeStrategy: {entry: 'replace'},
        entry: {
          react: ['react', 'react/jsx-runtime', 'react-dom/client'],
          main: {import: config.entry, dependOn: 'react'},
        },
      };
    },
  };
};
