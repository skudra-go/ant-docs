// load starts ant in the page, once, and resolves to the function that runs an
// example: run(id, params) gives what tools/playground records for it. ant is 3.6 MB
// to download, so the component calls this only when a reader is about to need it.
// onStop is called if ant stops, after which run no longer answers.

let loading;

export default function load(base, onStop) {
  loading ??= begin(base, onStop).catch((err) => {
    loading = undefined; // the next try starts again

    throw err;
  });

  return loading;
}

async function begin(base, onStop) {
  const [module] = await Promise.all([compile(`${base}ant.wasm.gz`), script(`${base}wasm_exec.js`)]);
  const go = new window.Go();
  const instance = await WebAssembly.instantiate(module, go.importObject);

  return new Promise((resolve, reject) => {
    window.antPlayground = (answer) => {
      delete window.antPlayground;
      resolve((id, params) => {
        const out = JSON.parse(answer(id, JSON.stringify(params)));

        if (out.error) {
          throw new Error(out.error);
        }

        return out;
      });
    };

    go.run(instance).then(() => {
      const stopped = new Error('ant stopped');

      loading = undefined;
      reject(stopped);
      onStop(stopped);
    }, reject);
  });
}

async function compile(url) {
  const answer = await fetch(url);

  if (!answer.ok) {
    throw new Error(`${url}: ${answer.status}`);
  }

  const body = await answer.arrayBuffer();
  const [a, b] = new Uint8Array(body, 0, 2);

  // A server may have unpacked it already, by serving a .gz file as an encoding.
  if (a !== 0x1f || b !== 0x8b) {
    return WebAssembly.compile(body);
  }

  return WebAssembly.compile(
    await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  );
}

function script(src) {
  if (window.Go) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const node = document.createElement('script');

    node.src = src;
    node.onload = resolve;
    node.onerror = () => {
      node.remove();
      reject(new Error(`${src} did not load`));
    };
    document.head.append(node);
  });
}
