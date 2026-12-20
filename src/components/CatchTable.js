import React from 'react';

// CatchTable says where each library catches a mistake in the query that Why ant
// compares, as a word in each cell, with the detail in its tooltip. Every cell was
// checked by compiling and running the mistake, or for sqlc by running sqlc generate
// 1.30 on it. The ant + antvet column shows what antvet adds to plain ant.
const libraries = ['ant', 'ant + antvet', 'GORM', 'Bun', 'ent', 'sqlc'];

const yes = {mark: 'yes', label: 'Compile error', title: 'Your editor and go build flag it'};
const no = {mark: 'no', label: 'Runtime error', title: 'It compiles, and fails when the query runs'};
const any = {
  mark: 'no',
  label: 'Not checked',
  title: 'It compiles, because the argument is an any. "18" works if the driver converts it, and "abc" fails when the query runs',
};
const sqlc = {mark: 'tool', label: 'sqlc generate', title: 'Caught when the code is generated, before the build'};
const antvet = {mark: 'tool', label: 'antvet', title: 'Reported by antvet in go vet, before the tests run'};
const na = {mark: 'na', label: 'n/a', title: 'Does not apply: there is no such step in this library'};
const none = {mark: 'yes', label: 'None', title: 'Nothing to generate'};
const codegen = (when) => ({mark: 'tool', label: 'Codegen', title: when});

const rows = [
  {mistake: 'Misspelled column', cells: [yes, yes, no, no, yes, sqlc]},
  {
    mistake: (
      <>
        <code>"18"</code> for an <code>int</code>
      </>
    ),
    cells: [yes, yes, any, any, yes, yes],
  },
  {mistake: 'Misspelled relation', cells: [yes, yes, no, no, yes, sqlc]},
  {
    mistake: 'Column of another model',
    full: true,
    cells: [
      {...no, title: 'It compiles, and ant refuses it with ErrWrongModel before sending the query'},
      antvet,
      no,
      no,
      yes,
      sqlc,
    ],
  },
  {
    mistake: 'Pointer that is not a probe field',
    full: true,
    cells: [{...no, title: 'It compiles, and ant returns ErrNotProbe when the query runs'}, antvet, na, na, na, na],
  },
  {
    mistake: 'Wrong type of key in Find',
    full: true,
    cells: [{...no, title: 'It compiles, and Find returns ErrKeyType when it runs'}, antvet, no, no, yes, yes],
  },
  {
    mistake: 'Generated code',
    cells: [
      none,
      none,
      none,
      none,
      codegen('Run go generate after a schema change'),
      codegen('Run sqlc generate after a query or schema change'),
    ],
  },
];

export default function CatchTable({short = false}) {
  return (
    <div className="verdict">
      <table className="verdict__table catch">
        <colgroup>
          <col className="verdict__label" />
          {libraries.map((name) => (
            <col key={name} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Mistake</th>
            {libraries.map((name) => (
              <th key={name} scope="col" className={name.startsWith('ant') ? 'verdict__ant' : undefined}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows
            .filter((row) => !(short && row.full))
            .map((row, i) => (
              <tr key={i}>
                <th scope="row">{row.mistake}</th>
                {row.cells.map((cell, j) => (
                  <td key={j} title={`${libraries[j]}: ${cell.title}`}>
                    <span className={`catch__badge catch__badge--${cell.mark}`}>{cell.label}</span>
                    <span className="sr-only">. {cell.title}</span>
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
