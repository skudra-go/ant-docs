import React from 'react';
import {data} from './BenchTable';

// SpeedChart draws one row of the benchmark table as bars, for a reader who won't
// open the benchmarks page. It takes its numbers from BenchTable, so the two can't
// disagree. ant has the accent colour and everything else is neutral: the bars
// compare one measure, and the labels say who is who.
const bars = [
  {key: 'antPgx', name: 'ant', sub: 'NoTracking, pgxext', ant: true},
  {key: 'ant', name: 'ant', sub: 'with change tracking', ant: true},
  {key: 'bun', name: 'Bun'},
  {key: 'ent', name: 'ent'},
  {key: 'gorm', name: 'GORM'},
  {key: 'pgx', name: 'Plain SQL', sub: 'pgx'},
  {key: 'sql', name: 'Plain SQL', sub: 'database/sql'},
];

export default function SpeedChart() {
  const row = data.time.find(({label}) => label === 'Read 1000 rows');
  const max = Math.max(...bars.map(({key}) => row[key]));
  const sorted = [...bars].sort((a, b) => row[a.key] - row[b.key]);

  return (
    <figure className="speed">
      <figcaption className="speed__caption">
        Time to read 1000 rows from PostgreSQL 17, in microseconds. Shorter is better.
      </figcaption>
      <ol className="speed__bars">
        {sorted.map(({key, name, sub, ant}) => (
          <li key={key} className={ant ? 'speed__row speed__row--ant' : 'speed__row'}>
            <span className="speed__name">
              {name}
              {sub && <span className="speed__sub"> {sub}</span>}
            </span>
            <span className="speed__track">
              <span className="speed__bar" style={{width: `${(row[key] / max) * 100}%`}} />
              <span className="speed__value">{row[key].toLocaleString('en-US')}</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
