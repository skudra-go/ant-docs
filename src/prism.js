import {useMemo} from 'react';
import clsx from 'clsx';
import Prism from 'prismjs/components/prism-core.js';
import 'prismjs/components/prism-clike.js';
import 'prismjs/components/prism-go.js';

// The part of prism-react-renderer this site uses: Prism, and Highlight, which gives
// its child the tokens of each line and the props to draw them with. It is imported
// under that package's name, see src/plugins/small-prism.js, and its output is the
// same. Go is built in, with clike, which it and many others extend. The classic theme
// adds the grammars of prism.additionalLanguages in docusaurus.config.js, and a
// language that isn't listed there is drawn as plain text.

// Prism would otherwise look for code in the page once it has loaded, and draw over
// what React did.
Prism.manual = true;

export {Prism};

// lines flattens Prism's nested tokens and splits them at line ends. A token has the
// types of every token it was inside of, outermost first.
function lines(tokens) {
  const out = [[]];

  const add = (token, outer) => {
    if (typeof token === 'string') {
      token.split(/\r\n|\r|\n/).forEach((content, i) => {
        if (i > 0) {
          out.push([]);
        }

        out[out.length - 1].push({types: outer.length > 0 ? outer : ['plain'], content});
      });

      return;
    }

    const types = [token.type]
      .concat(token.alias ?? [])
      .reduce((all, type) => (all[all.length - 1] === type ? all : all.concat(type)), outer);

    [].concat(token.content).forEach((inner) => add(inner, types));
  };

  tokens.forEach((token) => add(token, []));

  // An empty line keeps its height, and is copied as a line.
  out.forEach((line) => {
    if (line.length === 1 && line[0].content === '') {
      line[0].content = '\n';
      line[0].empty = true;
    }
  });

  return out;
}

// styles gives each token type its style in the theme.
function styles(theme) {
  const byType = {};

  theme.styles.forEach(({types, style}) => {
    types.forEach((type) => {
      byType[type] = {...byType[type], ...style};
    });
  });

  return byType;
}

// The block has the theme's background, so its lines don't repeat it.
function getLineProps({line, className, style, ...rest}, theme) {
  return {
    ...rest,
    className: clsx('token-line', className),
    style: {...theme.plain, backgroundColor: undefined, ...style},
  };
}

function getTokenProps({token, className, style, ...rest}, byType) {
  const {types, empty} = token;
  const own = Object.assign(
    empty && (types.length > 1 || types[0] === 'plain') ? {display: 'inline-block'} : {},
    ...types.map((type) => byType[type]),
    style,
  );

  return {
    ...rest,
    className: clsx('token', types, className),
    children: token.content,
    style: Object.keys(own).length > 0 ? own : undefined,
  };
}

export function Highlight({children, code, language, theme}) {
  const name = language.toLowerCase();
  const byType = useMemo(() => styles(theme), [theme]);

  const tokens = useMemo(() => {
    const grammar = Prism.languages[name];

    return lines(grammar ? Prism.tokenize(code, grammar) : [code]);
  }, [code, name]);

  return children({
    tokens,
    className: `prism-code language-${name}`,
    style: theme.plain,
    getLineProps: (props) => getLineProps(props, theme),
    getTokenProps: (props) => getTokenProps(props, byType),
  });
}
