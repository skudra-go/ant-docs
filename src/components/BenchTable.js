import React from 'react';

// BenchTable shows one metric from ant's tools/compare benchmarks: medians of 10
// runs on PostgreSQL 17, from tools/compare/results.txt in the ant repo, and from
// results-database-sql.txt for the ant columns without pgxext. The best
// library in each row is worked out here, so the colours can't disagree with the
// numbers. Plain SQL is the baseline and never wins, so it sits last, set apart
// from the libraries it doesn't compete with.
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
    {label: 'Read 1000 rows', ant: 1077, antNT: 979, antPgx: 712, gorm: 1882, bun: 1256, ent: 1288, sql: 937, pgx: 611},
    {label: 'Find one by key', ant: 102, antNT: 97.0, antPgx: 97.8, gorm: 107, bun: 96.5, ent: 104, sql: 92.7, pgx: 87.3},
    {label: 'Filter, sort, 10 rows', ant: 193, antNT: 183, antPgx: 179, gorm: 201, bun: 183, ent: 192, sql: 179},
    {label: '100 users, 500 posts', ant: 786, antNT: 738, antPgx: 620, gorm: 1417, bun: 983, ent: 1039, sql: 729, pgx: 569},
    {label: 'Insert one', ant: 103, gorm: 113, bun: 314, ent: 107, sql: 97.1},
    {label: 'Update one column', ant: 101, gorm: 111, bun: 127, ent: 105, sql: 96.7},
    {label: 'Load, edit, save', ant: 216, gorm: 231, bun: 244, ent: 514, sql: 195},
  ],
  memory: [
    {label: 'Read 1000 rows', ant: 356, antNT: 275, antPgx: 216, gorm: 391, bun: 295, ent: 589, sql: 257, pgx: 282},
    {label: 'Find one by key', ant: 3.5, antNT: 3.1, antPgx: 2.8, gorm: 5.7, bun: 6.3, ent: 4.9, sql: 1.5, pgx: 0.9},
    {label: 'Filter, sort, 10 rows', ant: 8.9, antNT: 7.6, antPgx: 6.6, gorm: 9.7, bun: 9.3, ent: 11.9, sql: 3.8},
    {label: '100 users, 500 posts', ant: 256, antNT: 223, antPgx: 201, gorm: 361, bun: 277, ent: 335, sql: 257, pgx: 264},
    {label: 'Insert one', ant: 1.8, gorm: 7.1, bun: 6.8, ent: 3.7, sql: 1.3},
    {label: 'Update one column', ant: 2.2, gorm: 5.6, bun: 5.0, ent: 3.1, sql: 0.3},
    {label: 'Load, edit, save', ant: 5.0, gorm: 11.2, bun: 11.2, ent: 10.7, sql: 1.8},
  ],
  allocs: [
    {label: 'Read 1000 rows', ant: 6810, antNT: 6793, antPgx: 2034, gorm: 14809, bun: 8790, ent: 15843, sql: 7772, pgx: 4010},
    {label: 'Find one by key', ant: 67, antNT: 50, antPgx: 29, gorm: 89, bun: 41, ent: 126, sql: 36, pgx: 15},
    {label: 'Filter, sort, 10 rows', ant: 129, antNT: 112, antPgx: 55, gorm: 219, bun: 124, ent: 305, sql: 99},
    {label: '100 users, 500 posts', ant: 3161, antNT: 3139, antPgx: 814, gorm: 9557, bun: 6218, ent: 8152, sql: 4063, pgx: 2332},
    {label: 'Insert one', ant: 34, gorm: 79, bun: 53, ent: 86, sql: 22},
    {label: 'Update one column', ant: 25, gorm: 61, bun: 14, ent: 64, sql: 8},
    {label: 'Load, edit, save', ant: 109, gorm: 146, bun: 52, ent: 269, sql: 44},
  ],
};

const units = {time: 'µs', memory: 'KiB', allocs: 'Allocations'};

// Results this close to the best are a tie, and share the green. Times within 10%
// changed order on a second machine; memory and allocations barely vary.
const ties = {time: 1.1, memory: 1.01, allocs: 1.01};

// Allocations are counts, so they never get a decimal place.
function format(value, metric) {
  return value >= 100 || metric === 'allocs' ? value.toLocaleString('en-US') : value.toFixed(1);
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
            const scored = columns.filter((c) => !c.baseline && row[c.key] !== undefined);
            const best = Math.min(...scored.map((c) => row[c.key]));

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

                  const wins = !c.baseline && value <= best * ties[metric];

                  return (
                    <td key={c.key} className={c.baseline ? 'verdict__baseline' : undefined}>
                      <span className={`verdict__fill${wins ? ' verdict__good' : ''}`}>{format(value, metric)}</span>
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
