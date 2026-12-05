const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);

export function html(schedule) {
  const rows = schedule.tasks.map(t => {
    const start = 100 * t.start / schedule.duration;
    const width = 100 * (t.finish - t.start) / schedule.duration;
    return '<tr><th>' + escape(t.id) + '</th><td>' + escape(t.pool) + '</td><td>' + t.start +
      '–' + t.finish + '</td><td>' + t.queueSeconds + '</td><td class="track"><i style="left:' +
      start + '%;width:' + width + '%"></i></td></tr>';
  }).join("\n");
  const usage = schedule.pools.map(p => '<li>' + escape(p.name) + ': ' + p.slots + ' Plätze, ' +
    (p.utilization * 100).toFixed(1) + '% belegt</li>').join("");
  return '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>BuildPath · Runner-Zeitplan</title><style>body{font:16px/1.5 system-ui;max-width:70rem;margin:4vw auto;padding:1rem;color:#20303f}' +
    'th,td{text-align:left;padding:.45rem;border-bottom:1px solid #bbb}.track{position:relative;width:38%;background:#eef1f4}' +
    'i{position:absolute;height:.75rem;top:35%;background:#275f85}table{width:100%;border-collapse:collapse}</style>' +
    '<h1>Runner-Zeitplan</h1><p>Dauer: ' + schedule.duration + ' s · Untergrenze: ' + schedule.lowerBound +
    ' s · Unbegrenzte Runner: ' + schedule.unlimitedDuration + ' s</p><ul>' + usage +
    '</ul><table><tr><th>Job</th><th>Pool</th><th>Zeit (s)</th><th>Wartezeit (s)</th><th>Verlauf</th></tr>' +
    rows + '</table></html>';
}
