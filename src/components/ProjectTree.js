import React, {useState} from 'react';
import clsx from 'clsx';

// ProjectTree draws a project's folders on the left and the file picked on the
// right. Each TreeFile is one file. A file with a fenced block inside shows that
// block, so the copy button and highlighting are the stock ones and doccheck
// type-checks the code. A file with href links to the section that shows it,
// and a file with neither is only named. `ant` marks a file that is there
// because of ant.
//
//   <ProjectTree>
//   <TreeFile path="cmd/server/main.go" ant note="one ant.Open">
//
//   ```go
//   package main
//   ```
//
//   </TreeFile>
//   <TreeFile path="internal/httpapi/session.go" ant href="#a-session-per-request" />
//   <TreeFile path="Dockerfile" />
//   </ProjectTree>
//
// Folders come from the paths, in the order the files are given. Every file's
// code is in the page, hidden but for the one picked, so the page reads the same
// without JavaScript and in search.
export function TreeFile({children}) {
  return <>{children}</>;
}

// rows lays the paths out as the lines of a tree, with the box drawing that
// `tree` prints.
function rows(files) {
  const root = {children: new Map()};

  files.forEach((file, index) => {
    const parts = file.path.split('/');
    let node = root;

    parts.forEach((name, depth) => {
      const leaf = depth === parts.length - 1;

      if (!node.children.has(name)) {
        node.children.set(name, {name, children: new Map(), file: leaf ? index : undefined});
      }

      node = node.children.get(name);
    });
  });

  const out = [];

  const walk = (node, prefix) => {
    const children = [...node.children.values()];

    children.forEach((child, i) => {
      const last = i === children.length - 1;
      const folder = child.file === undefined;

      out.push({
        prefix: prefix + (last ? '└── ' : '├── '),
        name: folder ? `${child.name}/` : child.name,
        file: child.file,
      });

      walk(child, prefix + (last ? '    ' : '│   '));
    });
  };

  walk(root, '');

  return out;
}

export default function ProjectTree({children, title = '.'}) {
  const files = React.Children.toArray(children)
    .filter((child) => child?.props?.path)
    .map((child) => ({...child.props, body: child.props.children}));

  const first = files.findIndex((file) => file.body);
  const [picked, pick] = useState(first);

  return (
    <div className="project-tree">
      <nav className="project-tree__files" aria-label="Project files">
        <div className="project-tree__row project-tree__root">{title}</div>
        {rows(files).map((row) => {
          const file = row.file === undefined ? undefined : files[row.file];
          const label = (
            <>
              <span className="project-tree__prefix" aria-hidden="true">
                {row.prefix}
              </span>
              <span className="project-tree__name">{row.name}</span>
              {file?.ant && <span className="project-tree__ant">ant</span>}
            </>
          );

          if (file?.body) {
            return (
              <button
                key={file.path}
                type="button"
                className={clsx('project-tree__row', 'project-tree__file', {
                  'project-tree__file--picked': row.file === picked,
                })}
                aria-pressed={row.file === picked}
                title={file.note}
                onClick={() => pick(row.file)}>
                {label}
              </button>
            );
          }

          if (file?.href) {
            return (
              <a key={file.path} className="project-tree__row project-tree__file" href={file.href} title={file.note}>
                {label}
                <span className="project-tree__jump" aria-hidden="true">
                  ↓
                </span>
              </a>
            );
          }

          return (
            <div key={file ? file.path : row.prefix + row.name} className="project-tree__row" title={file?.note}>
              {label}
            </div>
          );
        })}
      </nav>
      <div className="project-tree__code">
        {files.map((file, index) =>
          file.body ? (
            <section key={file.path} hidden={index !== picked} aria-label={file.path}>
              <div className="project-tree__path">
                {file.path}
                {file.note && <span className="project-tree__note">· {file.note}</span>}
              </div>
              {file.body}
            </section>
          ) : null,
        )}
      </div>
    </div>
  );
}
