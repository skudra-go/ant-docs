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
    {label: 'Read 1000 rows', best: 'antPgx', ant: 1310, antNT: 1164, antPgx: 878, gorm: 2170, bun: 1481, ent: 1507, sql: 1089, pgx: 739},
    {label: 'Find one by key', best: 'bun', ant: 149, antNT: 140, antPgx: 134, gorm: 151, bun: 133, ent: 144, sql: 128, pgx: 124},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 149, antNT: 137, antPgx: 132, gorm: 151, bun: 386, ent: 144, sql: 129, pgx: 124},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 267, antNT: 252, antPgx: 242, gorm: 273, bun: 247, ent: 261, sql: 236},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 1020, antNT: 951, antPgx: 786, gorm: 1716, bun: 1214, ent: 1251, sql: 908, pgx: 705},
    {label: 'Insert one', best: 'ent', ant: 150, gorm: 162, bun: 388, ent: 149, sql: 139},
    {label: 'Update one column', best: 'ent', ant: 149, gorm: 157, bun: 176, ent: 148, sql: 135},
    {label: 'Load, edit, save', best: 'ant', ant: 310, gorm: 313, bun: 320, ent: 675, sql: 267},
    {label: 'Page of orders', best: 'bun', ant: 1662, antNT: 1409, antPgx: 1347, gorm: 2030, bun: 1148, ent: 1906, sql: 1408},
    {label: 'Checkout', best: 'ent', ant: 1373, gorm: 1965, bun: 2298, ent: 1311, sql: 1157},
    {label: 'Edit an order', best: 'ent', ant: 1251, gorm: 1257, bun: 1977, ent: 1204, sql: 1095},
    {label: 'Best sellers report', best: 'ent', ant: 1851, gorm: 1820, bun: 1784, ent: 1782, sql: 1796},
  ],
  memory: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 356, antNT: 275, antPgx: 216, gorm: 391, bun: 295, ent: 589, sql: 257, pgx: 282},
    {label: 'Find one by key', best: 'antPgx', ant: 3.6, antNT: 3.0, antPgx: 2.8, gorm: 5.7, bun: 6.3, ent: 4.9, sql: 1.5, pgx: 1.0},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 3.6, antNT: 2.4, antPgx: 2.2, gorm: 5.7, bun: 7.2, ent: 4.9, sql: 1.5, pgx: 1.0},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 8.9, antNT: 7.5, antPgx: 6.6, gorm: 9.7, bun: 9.3, ent: 11.9, sql: 3.8},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 254, antNT: 221, antPgx: 198, gorm: 361, bun: 277, ent: 335, sql: 257, pgx: 264},
    {label: 'Insert one', best: 'ant', ant: 1.8, gorm: 7.1, bun: 6.8, ent: 3.7, sql: 1.3},
    {label: 'Update one column', best: 'ant', ant: 2.3, gorm: 5.6, bun: 5.0, ent: 3.1, sql: 0.3},
    {label: 'Load, edit, save', best: 'ant', ant: 5.1, gorm: 11.2, bun: 11.2, ent: 10.7, sql: 1.8},
    {label: 'Page of orders', best: 'antPgx', ant: 213, antNT: 95.3, antPgx: 89.3, gorm: 213, bun: 95.9, ent: 193, sql: 92.9},
    {label: 'Checkout', best: 'bun', ant: 38.7, gorm: 56.5, bun: 36.3, ent: 38.8, sql: 8.2},
    {label: 'Edit an order', best: 'ant', ant: 23.1, gorm: 40.2, bun: 38.5, ent: 27.8, sql: 7.1},
    {label: 'Best sellers report', best: 'ent', ant: 13.7, gorm: 12.9, bun: 8.3, ent: 4.5, sql: 2.1},
  ],
  allocs: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 6809, antNT: 6792, antPgx: 2033, gorm: 14810, bun: 8790, ent: 15843, sql: 7772, pgx: 4010},
    {label: 'Find one by key', best: 'antPgx', ant: 66, antNT: 49, antPgx: 28, gorm: 89, bun: 41, ent: 126, sql: 36, pgx: 15},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 64, antNT: 43, antPgx: 22, gorm: 88, bun: 61, ent: 125, sql: 36, pgx: 15},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 128, antNT: 111, antPgx: 54, gorm: 219, bun: 124, ent: 305, sql: 99},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 3157, antNT: 3135, antPgx: 810, gorm: 9558, bun: 6218, ent: 8152, sql: 4063, pgx: 2332},
    {label: 'Insert one', best: 'ant', ant: 34, gorm: 79, bun: 53, ent: 86, sql: 22},
    {label: 'Update one column', best: 'bun', ant: 25, gorm: 61, bun: 14, ent: 64, sql: 8},
    {label: 'Load, edit, save', best: 'bun', ant: 108, gorm: 146, bun: 52, ent: 269, sql: 44},
    {label: 'Page of orders', best: 'antPgx', ant: 3561, antNT: 2312, antPgx: 1507, gorm: 4904, bun: 2472, ent: 4318, sql: 2228},
    {label: 'Checkout', best: 'bun', ant: 664, gorm: 752, bun: 317, ent: 846, sql: 202},
    {label: 'Edit an order', best: 'bun', ant: 387, gorm: 527, bun: 258, ent: 685, sql: 150},
    {label: 'Best sellers report', best: 'bun', ant: 185, gorm: 220, bun: 108, ent: 187, sql: 87},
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
