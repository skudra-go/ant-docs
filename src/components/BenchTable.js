import React from 'react';

// BenchTable shows one metric from ant's tools/compare benchmarks on PostgreSQL 17:
// the mean of five runs, as `go run ./summary results` prints it there. best is the
// column that tool marks: the lowest number in the row, or a list of columns where
// two libraries show the same one. Plain SQL is the baseline and never wins, so it
// sits last, set apart from the libraries it doesn't compete with. info is a note on
// one number, by its column.
const columns = [
  {key: 'ant', name: 'ant', sub: 'tracking, SaveChanges'},
  {key: 'antNT', name: 'ant', sub: 'plain'},
  {key: 'antPgx', name: 'ant', sub: 'plain, pgxext'},
  {key: 'gorm', name: 'GORM'},
  {key: 'bun', name: 'Bun'},
  {key: 'ent', name: 'ent'},
  {key: 'sql', name: 'Plain SQL', sub: 'database/sql', baseline: true},
  {key: 'pgx', name: 'Plain SQL', sub: 'pgx', baseline: true},
];

export const data = {
  time: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 1400, antNT: 1253, antPgx: 917, gorm: 2290, bun: 1558, ent: 1587, sql: 1160, pgx: 766},
    {label: 'Find one by key', best: 'antPgx', ant: 150, antNT: 139, antPgx: 134, gorm: 152, bun: 136, ent: 147, sql: 130, pgx: 126},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 149, antNT: 141, antPgx: 135, gorm: 152, bun: 415, ent: 148, sql: 131, pgx: 127},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 270, antNT: 258, antPgx: 247, gorm: 278, bun: 253, ent: 270, sql: 244},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 1077, antNT: 1009, antPgx: 822, gorm: 1850, bun: 1268, ent: 1332, sql: 956, pgx: 728},
    {label: 'Insert one', best: 'antPgx', ant: 168, antNT: 153, antPgx: 150, gorm: 164, bun: 425, ent: 153, sql: 141},
    {label: 'Update one column', best: ['antNT', 'ent'], antNT: 149, antPgx: 150, gorm: 158, bun: 175, ent: 149, sql: 136},
    {label: 'Load, edit, save', best: 'antPgx', ant: 314, antNT: 296, antPgx: 292, gorm: 320, bun: 328, ent: 681, sql: 271},
    {label: 'Insert 100 rows', best: 'bun', ant: 1322, antNT: 1071, antPgx: 839, gorm: 765, bun: 584, ent: 889, sql: 446},
    {label: 'Upsert 100 rows', best: 'antNT', antNT: 1009, antPgx: 1009, gorm: 1111, bun: 1748, ent: 1246, sql: 863},
    {label: 'Load 100, change each, save', best: 'antPgx', ant: 1562, antNT: 948, antPgx: 928, gorm: 1617, bun: 1859, ent: 1693, sql: 824},
    {label: 'Filtered list, four filters', best: 'bun', antNT: 529, antPgx: 524, gorm: 541, bun: 319, ent: 650, sql: 444, info: {bun: 'The same four filters come again and again. That suits Bun, which puts values into the SQL text. The next row has other values each time.'}},
    {label: 'Filtered list, other values each time', best: 'antPgx', antNT: 529, antPgx: 525, gorm: 545, bun: 773, ent: 667, sql: 475},
    {label: 'Page of orders', best: 'bun', ant: 1774, antNT: 1481, antPgx: 1418, gorm: 2152, bun: 1183, ent: 2015, sql: 1313, info: {bun: 'Bun reads the page and counts the orders at the same time, on two connections. The others use one. On one connection, Bun is about as fast as ant.'}},
    {label: 'Page of orders, 16 at once', best: 'antPgx', ant: 797, antNT: 648, antPgx: 606, gorm: 934, bun: 642, ent: 846, sql: 594, info: {bun: 'Bun uses two connections for each request here too, one to read the page and one to count.'}},
    {label: 'Checkout', best: 'antPgx', ant: 1448, antNT: 1371, antPgx: 1322, gorm: 2049, bun: 2538, ent: 1385, sql: 1210},
    {label: 'Edit an order', best: 'antPgx', ant: 1299, antNT: 1265, antPgx: 1237, gorm: 1334, bun: 2171, ent: 1260, sql: 1134},
    {label: 'Best sellers report', best: 'bun', antNT: 1824, antPgx: 1823, gorm: 1830, bun: 1774, ent: 1778, sql: 1755},
  ],
  memory: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 356, antNT: 275, antPgx: 233, gorm: 391, bun: 295, ent: 589, sql: 257, pgx: 282},
    {label: 'Find one by key', best: 'antPgx', ant: 3.6, antNT: 2.4, antPgx: 2.2, gorm: 5.7, bun: 6.3, ent: 4.9, sql: 1.5, pgx: 0.9},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 3.6, antNT: 2.4, antPgx: 2.2, gorm: 5.7, bun: 7.2, ent: 4.9, sql: 1.5, pgx: 0.9},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 8.9, antNT: 7.5, antPgx: 6.6, gorm: 9.7, bun: 9.2, ent: 11.9, sql: 3.8},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 254, antNT: 221, antPgx: 204, gorm: 361, bun: 277, ent: 335, sql: 257, pgx: 264},
    {label: 'Insert one', best: 'antPgx', ant: 4.2, antNT: 1.8, antPgx: 1.6, gorm: 7.1, bun: 6.8, ent: 3.7, sql: 1.3},
    {label: 'Update one column', best: 'antPgx', antNT: 2.3, antPgx: 2.3, gorm: 5.6, bun: 5.0, ent: 3.1, sql: 0.3},
    {label: 'Load, edit, save', best: 'antPgx', ant: 5.1, antNT: 4.8, antPgx: 4.5, gorm: 11.2, bun: 11.2, ent: 10.7, sql: 1.8},
    {label: 'Insert 100 rows', best: 'bun', ant: 303, antNT: 203, antPgx: 168, gorm: 209, bun: 54.6, ent: 339, sql: 44.2},
    {label: 'Upsert 100 rows', best: 'bun', antNT: 204, antPgx: 204, gorm: 220, bun: 81.2, ent: 387, sql: 122},
    {label: 'Load 100, change each, save', best: 'antPgx', ant: 239, antNT: 106, antPgx: 105, gorm: 325, bun: 130, ent: 491, sql: 59.7},
    {label: 'Filtered list, four filters', best: 'bun', antNT: 14.6, antPgx: 14.5, gorm: 15.6, bun: 12.3, ent: 33.2, sql: 5.2},
    {label: 'Filtered list, other values each time', best: 'bun', antNT: 15.1, antPgx: 14.9, gorm: 15.8, bun: 13.2, ent: 33.7, sql: 5.2},
    {label: 'Page of orders', best: 'antPgx', ant: 213, antNT: 94.5, antPgx: 90.8, gorm: 213, bun: 95.7, ent: 193, sql: 92.9},
    {label: 'Page of orders, 16 at once', best: 'antPgx', ant: 212, antNT: 94.6, antPgx: 87.4, gorm: 213, bun: 95.9, ent: 194, sql: 93.2},
    {label: 'Checkout', best: 'antPgx', ant: 38.6, antNT: 21.9, antPgx: 18.7, gorm: 56.4, bun: 36.2, ent: 39.1, sql: 8.2},
    {label: 'Edit an order', best: 'antPgx', ant: 23.1, antNT: 20.1, antPgx: 18.7, gorm: 40.1, bun: 38.5, ent: 27.9, sql: 7.1},
    {label: 'Best sellers report', best: 'ent', antNT: 13.7, antPgx: 13.6, gorm: 13.0, bun: 8.3, ent: 4.5, sql: 2.1},
  ],
  allocs: [
    {label: 'Read 1000 rows', best: 'antPgx', ant: 6809, antNT: 6792, antPgx: 2035, gorm: 14809, bun: 8790, ent: 15843, sql: 7772, pgx: 4010},
    {label: 'Find one by key', best: 'antPgx', ant: 66, antNT: 44, antPgx: 23, gorm: 89, bun: 41, ent: 126, sql: 36, pgx: 15},
    {label: 'Find one, a new key each time', best: 'antPgx', ant: 64, antNT: 43, antPgx: 22, gorm: 88, bun: 62, ent: 125, sql: 36, pgx: 15},
    {label: 'Filter, sort, 10 rows', best: 'antPgx', ant: 128, antNT: 111, antPgx: 54, gorm: 219, bun: 124, ent: 305, sql: 99},
    {label: '100 users, 500 posts', best: 'antPgx', ant: 3157, antNT: 3135, antPgx: 811, gorm: 9558, bun: 6218, ent: 8152, sql: 4063, pgx: 2332},
    {label: 'Insert one', best: 'antPgx', ant: 76, antNT: 35, antPgx: 31, gorm: 79, bun: 54, ent: 86, sql: 23},
    {label: 'Update one column', best: 'bun', antNT: 25, antPgx: 25, gorm: 61, bun: 14, ent: 64, sql: 8},
    {label: 'Load, edit, save', best: 'antPgx', ant: 108, antNT: 69, antPgx: 48, gorm: 146, bun: 52, ent: 269, sql: 44},
    {label: 'Insert 100 rows', best: 'bun', ant: 2674, antNT: 1006, antPgx: 910, gorm: 2289, bun: 735, ent: 4688, sql: 537},
    {label: 'Upsert 100 rows', best: 'bun', antNT: 1122, antPgx: 1122, gorm: 2193, bun: 833, ent: 4843, sql: 1176},
    {label: 'Load 100, change each, save', best: 'antPgx', ant: 3197, antNT: 1584, antPgx: 1191, gorm: 3983, bun: 1659, ent: 6907, sql: 1512},
    {label: 'Filtered list, four filters', best: 'bun', antNT: 213, antPgx: 204, gorm: 345, bun: 169, ent: 650, sql: 145},
    {label: 'Filtered list, other values each time', best: 'bun', antNT: 217, antPgx: 208, gorm: 352, bun: 188, ent: 662, sql: 146},
    {label: 'Page of orders', best: 'antPgx', ant: 3561, antNT: 2302, antPgx: 1499, gorm: 4903, bun: 2471, ent: 4318, sql: 2228},
    {label: 'Page of orders, 16 at once', best: 'antPgx', ant: 3568, antNT: 2311, antPgx: 1506, gorm: 4916, bun: 2480, ent: 4332, sql: 2237},
    {label: 'Checkout', best: 'antPgx', ant: 664, antNT: 353, antPgx: 269, gorm: 751, bun: 322, ent: 847, sql: 202},
    {label: 'Edit an order', best: 'antPgx', ant: 392, antNT: 306, antPgx: 229, gorm: 528, bun: 263, ent: 688, sql: 151},
    {label: 'Best sellers report', best: 'bun', antNT: 185, antPgx: 179, gorm: 220, bun: 108, ent: 187, sql: 87},
  ],
};

// thousands writes a whole number as 1,234. toLocaleString does too, but its first call
// loads the browser's number formats, which held a phone up for 50 ms.
export function thousands(value) {
  return String(value).replace(/\B(?=(\d{3})+$)/g, ',');
}

// Info is a note on a number: an i that shows it on hover, on focus and on a tap.
// Escape closes it. The page says the same in its text, for a copy without the table.
function Info({id, children}) {
  return (
    <button
      type="button"
      className="verdict__info"
      aria-label="About this number"
      aria-describedby={id}
      onKeyDown={(event) => event.key === 'Escape' && event.currentTarget.blur()}>
      <span aria-hidden="true">i</span>
      <span role="tooltip" id={id} className="verdict__tip">
        {children}
      </span>
    </button>
  );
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
                      <span className={`verdict__fill${[row.best].flat().includes(c.key) ? ' verdict__good' : ''}`}>
                        {row.info?.[c.key] && (
                          <Info id={`${metric}-${row.label}-${c.key}`.replace(/\W+/g, '-')}>{row.info[c.key]}</Info>
                        )}
                        {format(value, metric)}
                      </span>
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
