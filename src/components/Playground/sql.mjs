// What the Playground component does to an example before it shows it: the values
// it starts with, the parts of its lines, and the SQL as tokens, with what differs
// from the first database marked. No React here, so src/playground.test.mjs can
// test it.

const placeholder = /«(\w+):([^»]*)»/g;

// start returns the switches and values an example starts with, in the form that
// tools/playground reads (Params in examples.go).
export function start(example) {
  const params = {on: {}, ints: {}, texts: {}};

  for (const line of example.lines) {
    if (line.key) {
      params.on[line.key] = !line.off;
    }

    for (const [, name, value] of line.code.matchAll(placeholder)) {
      if (/^-?\d+$/.test(value)) {
        params.ints[name] = Number(value);
      } else {
        params.texts[name] = value;
      }
    }
  }

  return params;
}

const go =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*")|\b(func|return|if|for|range)\b|\b(nil|true|false|\d+)\b|\b([A-Za-z_]\w*)(?=\()/g;
const goKinds = ['comment', 'string', 'keyword', 'number', 'function'];

function goTokens(text) {
  const out = [];
  let from = 0;

  for (const m of text.matchAll(go)) {
    if (m.index > from) {
      out.push({text: text.slice(from, m.index)});
    }

    out.push({text: m[0], kind: goKinds[m.slice(1).findIndex((part) => part !== undefined)]});
    from = m.index + m[0].length;
  }

  if (from < text.length) {
    out.push({text: text.slice(from)});
  }

  return out;
}

// parts splits a line of Go into tokens and the values that can be changed.
export function parts(code) {
  const out = [];
  let from = 0;

  for (const m of code.matchAll(placeholder)) {
    out.push(...goTokens(code.slice(from, m.index)), {field: m[1]});
    from = m.index + m[0].length;
  }

  return [...out, ...goTokens(code.slice(from))];
}

const token = /\$\d+|@p\d+|\?|N?'(?:[^']|'')*'|"[^"]*"|`[^`]*`|\[[^\]]*\]|\w+|\s+|[^\s\w]/g;
const clause =
  /^(FROM|WHERE|JOIN|LEFT|ORDER|GROUP|HAVING|LIMIT|OFFSET|SET|VALUES|RETURNING|OUTPUT|ON|USING|WHEN|FOR|AND)$/;

// tokens splits a statement, puts each clause on a line of its own, and gives each
// placeholder its argument.
export function tokens({sql, args}) {
  const formatted = /^\s*CREATE/.test(sql); // ant breaks these into lines itself
  const out = [];
  let depth = 0;
  let n = 0;
  let between = false;
  let previous = '';

  for (const text of sql.trim().match(token) ?? []) {
    if (/^\s+$/.test(text)) {
      out.push({text: formatted ? text : ' ', space: true});

      continue;
    }

    if (text === '(') {
      depth++;
    } else if (text === ')') {
      depth--;
    } else if (text === 'BETWEEN') {
      between = true;
    }

    // The AND of BETWEEN a AND b stays on its line.
    const joins = text === 'AND' && between;

    if (joins) {
      between = false;
    }

    const breaks = !formatted && depth === 0 && previous && !joins && clause.test(text);

    if (breaks && !/^(DO|CONFLICT|UPDATE|LEFT)$/.test(previous)) {
      if (out.at(-1)?.space) {
        out.pop();
      }

      out.push({text: text === 'AND' ? '\n  ' : '\n', space: true});
    }

    const t = {text};

    if (/^(\$|@p)\d+$/.test(text)) {
      t.arg = args[Number(text.replace(/\D+/, '')) - 1];
    } else if (text === '?' && n < args.length) {
      t.arg = args[n++];
    } else if (/^[A-Z_]{2,}$/.test(text)) {
      t.keyword = true;
    }

    out.push(t);
    previous = text;
  }

  return out;
}

// plain is a token without what each database only spells in its own way: the
// placeholder and the quotes around a name.
const plain = (text) => (/^(\$\d+|@p\d+|\?)$/.test(text) ? '?' : text.replace(/^["`[](.*)["`\]]$/, '$1'));

// differ marks the tokens of b that a doesn't have, by their longest common
// subsequence.
export function differ(a, b) {
  const x = a.filter((t) => !t.space).map((t) => plain(t.text));
  const words = b.filter((t) => !t.space);
  const y = words.map((t) => plain(t.text));

  if (x.length * y.length > 4e6) {
    return b;
  }

  const common = Array.from({length: x.length + 1}, () => new Uint16Array(y.length + 1));

  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      common[i][j] = x[i] === y[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }

  const marked = new Set();

  for (let i = 0, j = 0; j < y.length; ) {
    if (i < x.length && x[i] === y[j]) {
      i++;
      j++;
    } else if (i < x.length && common[i + 1][j] >= common[i][j + 1]) {
      i++;
    } else {
      marked.add(words[j++]);
    }
  }

  return b.map((t) => (marked.has(t) ? {...t, differs: true} : t));
}

// runs groups tokens so that neighbours that differ, and the spaces between them,
// share one mark.
export function runs(list) {
  const out = [];

  for (let i = 0; i < list.length; ) {
    if (!list[i].differs) {
      out.push({tokens: [list[i++]]});

      continue;
    }

    let end = i;

    for (let j = i; j < list.length && (list[j].differs || list[j].space); j++) {
      if (list[j].differs) {
        end = j;
      }
    }

    out.push({differs: true, tokens: list.slice(i, end + 1)});
    i = end + 1;
  }

  return out;
}

// cards turns what each database was sent into what the page shows: databases that
// got the same share a card, and each is compared with the first.
export function cards(outputs) {
  const out = [];

  for (const {database, statements, error} of outputs) {
    const key = JSON.stringify([statements, error]);
    const twin = out.find((card) => card.key === key);

    if (twin) {
      twin.names.push(database);
    } else {
      out.push({key, names: [database], error, sent: statements.map(tokens)});
    }
  }

  const [base, ...others] = out;

  // Only statements in the same place are compared, and none that led to an error.
  for (const card of others) {
    if (!card.error && !base.error) {
      card.sent = card.sent.map((list, i) => (base.sent[i] ? differ(base.sent[i], list) : list));
    }
  }

  return out;
}

export function literal(value) {
  if (value === null || value === undefined) {
    return 'NULL';
  }

  if (typeof value === 'string') {
    return `'${value.replaceAll("'", "''")}'`;
  }

  return Array.isArray(value) ? `{${value.join(', ')}}` : String(value);
}

export function names(list) {
  return list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
}
