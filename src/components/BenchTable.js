import React from 'react';

// BenchTable shows one metric from ant's tools/compare benchmarks on PostgreSQL 17:
// the mean of five runs, as `go run ./summary results` prints it there. best is the
// column that tool marks: the lowest number in the row, or a list of columns where
// two libraries show the same one. Plain SQL is the baseline and never wins, so it
// sits last, set apart from the libraries it doesn't compete with.
const columns = [
  {key: 'ant', name: 'ant'},
  {key: 'antNT', name: 'ant', sub: 'NoTracking'},
  {key: 'antPgx', name: 'ant', sub: 'NoTracking, pgxext'},
  {key: 'gorm', name: 'GORM'},
  {key: 'bun', name: 'Bun'},
  {key: 'ent', name: 'ent'},
  {key: 'sql', name: 'Plain SQL', sub: 'database/sql', baseline: true},
  {key: 'pgx', name: 'Plain SQL', sub: 'pgx', baseline: true},
];

export const data = {
  time: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 1234, antNT: 1106, antPgx: 809, gorm: 2082, bun: 1407, ent: 1448, sql: 1051, pgx: 686},
    {label: 'Find one by key', best: ['antPgx', 'bun'], ant: 133, antNT: 126, antPgx: 121, gorm: 136, bun: 121, ent: 131, sql: 117, pgx: 113},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 133, antNT: 122, antPgx: 119, gorm: 136, bun: 356, ent: 130, sql: 118, pgx: 113},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 244, antNT: 229, antPgx: 218, gorm: 252, bun: 225, ent: 242, sql: 217},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 949, antNT: 880, antPgx: 730, gorm: 1641, bun: 1147, ent: 1194, sql: 851, pgx: 653},
    {label: 'Insert one', best: 'ant', ant: 134, gorm: 146, bun: 360, ent: 136, sql: 126},
    {label: 'Update one column', best: 'ant', ant: 133, gorm: 141, bun: 161, ent: 134, sql: 122},
    {label: 'Load, edit, save', best: 'ant', ant: 278, gorm: 283, bun: 296, ent: 617, sql: 242},
  ],
  memory: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 356, antNT: 275, antPgx: 223, gorm: 391, bun: 295, ent: 589, sql: 257, pgx: 282},
    {label: 'Find one by key', best: 'antPgx', ant: 3.6, antNT: 3.1, antPgx: 2.8, gorm: 5.7, bun: 6.3, ent: 4.9, sql: 1.5, pgx: 0.9},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 3.6, antNT: 2.5, antPgx: 2.2, gorm: 5.7, bun: 7.2, ent: 4.9, sql: 1.5, pgx: 1.0},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 8.9, antNT: 7.6, antPgx: 6.6, gorm: 9.7, bun: 9.3, ent: 11.9, sql: 3.8},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 256, antNT: 223, antPgx: 202, gorm: 361, bun: 277, ent: 335, sql: 257, pgx: 264},
    {label: 'Insert one', best: 'ant', ant: 1.8, gorm: 7.1, bun: 6.8, ent: 3.7, sql: 1.3},
    {label: 'Update one column', best: 'ant', ant: 2.2, gorm: 5.6, bun: 5.0, ent: 3.1, sql: 0.3},
    {label: 'Load, edit, save', best: 'ant', ant: 5.1, gorm: 11.2, bun: 11.2, ent: 10.7, sql: 1.8},
  ],
  allocs: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 6810, antNT: 6793, antPgx: 2035, gorm: 14810, bun: 8790, ent: 15843, sql: 7772, pgx: 4010},
    {label: 'Find one by key', best: 'antPgx', ant: 67, antNT: 50, antPgx: 29, gorm: 89, bun: 41, ent: 126, sql: 36, pgx: 15},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 65, antNT: 44, antPgx: 23, gorm: 88, bun: 61, ent: 125, sql: 36, pgx: 15},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 129, antNT: 112, antPgx: 55, gorm: 219, bun: 124, ent: 305, sql: 99},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 3161, antNT: 3139, antPgx: 815, gorm: 9558, bun: 6218, ent: 8152, sql: 4063, pgx: 2332},
    {label: 'Insert one', best: 'ant', ant: 34, gorm: 79, bun: 53, ent: 86, sql: 22},
    {label: 'Update one column', best: 'bun', ant: 25, gorm: 61, bun: 14, ent: 64, sql: 8},
    {label: 'Load, edit, save', best: 'bun', ant: 109, gorm: 146, bun: 52, ent: 269, sql: 44},
  ],
};

// thousands writes a whole number as 1,234. toLocaleString does too, but its first call
// loads the browser's number formats, which held a phone up for 50 ms.
export function thousands(value) {
  return String(value).replace(/\B(?=(\d{3})+$)/g, ',');
}

const units = {time: 'µs', memory: 'KiB', allocs: 'Allocations'};

// Allocations are counts, so they never get a decimal place.
function format(value, metric) {
  return value >= 100 || metric === 'allocs' ? thousands(value) : value.toFixed(1);
}

export default function BenchTable({metric}) {
  return (
    <div className="verdict">
      <table className="verdict__table verdict__table--bench">
        <colgroup>
          <col className="verdict__label" />
          {columns.map((c) => (
            <col
              key={c.key}
              className={c.baseline ? 'verdict__baseline' : undefined}
            />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th>
              <span className="verdict__name">{units[metric]} per operation</span>
              <span className="verdict__sub">lower is better</span>
            </th>
            {columns.map((c) => (
              <th
                key={c.key}
                className={c.baseline ? 'verdict__baseline' : c.name === 'ant' ? 'verdict__ant' : undefined}>
                <span className="verdict__name">{c.name}</span>
                <span className="verdict__sub">{c.sub || '\u00a0'}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data[metric].map((row) => {
            return (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {columns.map((c) => {
                  const value = row[c.key];

                  if (value === undefined) {
                    return (
                      <td key={c.key} className={c.baseline ? 'verdict__baseline verdict__none' : 'verdict__none'}>
                        <span className="verdict__fill">–</span>
                      </td>
                    );
                  }

                  return (
                    <td key={c.key} className={c.baseline ? 'verdict__baseline' : undefined}>
                      <span className={`verdict__fill${[row.best].flat().includes(c.key) ? ' verdict__good' : ''}`}>{format(value, metric)}</span>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
