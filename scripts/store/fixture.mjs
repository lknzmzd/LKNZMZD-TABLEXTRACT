// Fictional logistics reports for store captures. The only UI these pages
// render is a source report. Chrome supplies the complete TableXtract UI.
import { readFileSync } from 'node:fs'
const face = readFileSync(
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
).toString('base64')
const hubs = ['Berlin', 'Porto', 'Lyon', 'Warsaw', 'Turin', 'Oslo', 'Ghent', 'Bremen']
const stock = [
  [860, 114],
  [725, 96],
  [684, 137],
  [590, 78],
  [510, 105],
  [480, 68],
  [421, 58],
  [352, 94],
]
const trips = [
  ['R124', 'Rail', 'Berlin', 42, 980],
  ['R125', 'Road', 'Bremen', 16, 490],
  ['R126', 'Sea', 'Porto', 68, 1280],
  ['R127', 'Rail', 'Lyon', 34, 820],
  ['R128', 'Rail', 'Warsaw', 38, 870],
  ['R129', 'Road', 'Turin', 12, 360],
  ['R130', 'Sea', 'Oslo', 48, 750],
  ['R131', 'Road', 'Ghent', 18, 415],
]
const pairs = [
  [42, 108, 31, 96],
  [35, 92, 28, 75],
  [23, 68, 31, 73],
  [38, 97, 32, 89],
  [19, 49, 21, 56],
  [17, 39, 14, 28],
]
const boxes = [
  ['Mailer', 185, 25],
  ['Small carton', 240, 70],
  ['Large carton', 165, 15],
  ['Padded bag', 211, 52],
  ['Tube', 96, 22],
  ['Pallet', 48, 11],
]
const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const colors = ['#4a68e4', '#19a88f', '#ec9656', '#8c69cc']
function bar(val, max, color) {
  return '<i style="--pct:' + Math.round((val / max) * 100) + '%;--fill:' + color + '"></i>'
}
function table(title, heads, rows, cls = '') {
  const data = rows
    .map((r) => '<tr>' + r.map((v, j) => '<td>' + v + '</td>').join('') + '</tr>')
    .join('')
  const head =
    typeof heads === 'string'
      ? heads
      : '<tr>' + heads.map((x) => '<th scope="col">' + x + '</th>').join('') + '</tr>'
  return (
    '<section><h2>' +
    title +
    '</h2><table aria-label="' +
    title +
    '" class="' +
    cls +
    '"><thead>' +
    head +
    '</thead><tbody>' +
    data +
    '</tbody></table></section>'
  )
}
function hero(label, title, stats) {
  return (
    '<div class="mast"><small>' +
    label +
    '</small><h1>' +
    title +
    '</h1></div>' +
    (stats
      ? '<aside>' +
        stats
          .map(([caption, value]) => '<div><em>' + caption + '</em><strong>' + value + '</strong></div>')
          .join('') +
        '</aside>'
      : '')
  )
}
function sums(rs, c) {
  return rs.reduce((a, r) => a + r[c], 0)
}
const format = (n) => n.toLocaleString('en-US')
function chart(a, b) {
  return (
    '<figure><div class="legend"><b>Weekly volume</b><span>Received</span><span>Sent</span></div><div class="bars">' +
    a
      .map(
        (n, i) =>
          '<div><div style="height:' +
          n * 2 +
          'px"></div><div style="height:' +
          b[i] * 2 +
          'px"></div><label>' +
          hubs[i] +
          '</label></div>',
      )
      .join('') +
    '</div></figure>'
  )
}
const groupHead =
  '<tr><th rowspan="2">Hub</th><th colspan="2">Inbound</th><th colspan="2">Outbound</th></tr><tr><th>Loads</th><th>Boxes</th><th>Loads</th><th>Boxes</th></tr>'
function report(sample) {
  switch (sample) {
    case 'preview': {
      const total = sums(stock, 0),
        held = sums(stock, 1)
      return (
        hero('Stock report', 'Warehouse inventory', [
          ['On hand', format(total)],
          ['Reserved', format(held)],
          ['Available', format(total - held)],
        ]) +
        table(
          'Stock by hub',
          ['Hub', 'On hand', 'Reserved', 'Available'],
          stock.map(([a, b], i) => [hubs[i], a, b, bar(a - b, 800, colors[0]) + (a - b)]),
          'stock',
        )
      )
    }
    case 'pick':
      return (
        hero('Weekly report', 'Packing supplies') +
        '<article>' +
        table('Packaging on hand', ['Item', 'Stock', 'On order'], boxes, 'compact') +
        table(
          'Packing line output',
          ['Day', 'Packed', 'Shipped'],
          week.map((day, i) => [day, 451 + i * 28, 422 + i * 25]),
          'compact',
        ) +
        '</article>'
      )
    case 'custom':
      return (
        hero('Freight report', 'Scheduled routes', [
          [
            'Rail loads',
            format(
              sums(
                trips.filter((r) => r[1] === 'Rail'),
                3,
              ),
            ),
          ],
          [
            'Road loads',
            format(
              sums(
                trips.filter((r) => r[1] === 'Road'),
                3,
              ),
            ),
          ],
          [
            'Sea loads',
            format(
              sums(
                trips.filter((r) => r[1] === 'Sea'),
                3,
              ),
            ),
          ],
        ]) +
        table(
          'Freight schedule',
          ['Route', 'Mode', 'Hub', 'Loads', 'Cost (€)'],
          trips.map(([route, mode, ...data]) => [
            route,
            '<span class="tag ' + mode + '">' + mode + '</span>',
            ...data,
          ]),
          'freight',
        )
      )
    case 'merges':
      return (
        hero('Flow report', 'Inbound and outbound') +
        chart(
          pairs.map((r) => r[0]),
          pairs.map((r) => r[2]),
        ) +
        table(
          'Shipments by hub',
          groupHead,
          pairs.map((r, i) => [hubs[i], ...r]),
          'grouped',
        )
      )
    case 'sheets':
      return (
        hero('Stock report', 'Monthly reconciliation') +
        '<article>' +
        table(
          'Orders',
          ['Hub', 'Orders', 'Units'],
          [
            [260, 626],
            [236, 581],
            [182, 418],
            [175, 381],
          ].map((r, i) => [hubs[i], ...r]),
          'compact',
        ) +
        table(
          'Returns',
          ['Hub', 'Returns', 'Units'],
          [
            [16, 24],
            [12, 21],
            [14, 20],
            [8, 15],
          ].map((r, i) => [hubs[i], ...r]),
          'compact',
        ) +
        '</article>' +
        table(
          'Inventory adjustments',
          ['Hub', 'Action', 'Reason', 'Units'],
          [
            ['Berlin', 'Added', 'Recount', 16],
            ['Porto', 'Removed', 'Damage', 5],
            ['Lyon', 'Added', 'Transfer', 25],
          ],
          'adjust',
        )
      )
    default:
      throw Error('Unknown report')
  }
}

export function fixture(sample) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Operations · Sample reports</title>
<link rel="icon" href="data:,">
<style>
@font-face{font-family:Inter;src:url('data:font/woff2;base64,${face}') format('woff2');font-weight:100 900;font-display:block}
*{box-sizing:border-box}
body{margin:0;color:#14263f;font:16px Inter,Arial,sans-serif;letter-spacing:-.3px;background:#eff3f9;font-variant-numeric:tabular-nums}
nav{display:flex;align-items:center;height:75px;border-bottom:1px solid #dfe6f0;background:white;gap:12px;padding:0 54px}
nav strong{font-size:21px;letter-spacing:-.9px;font-weight:745}
nav svg{width:32px;height:32px}
nav em{margin-left:7px;border-left:1px solid #d8e0ec;padding:3px 0 3px 20px;font-style:normal;color:#556784;font-size:15px}
nav span{margin-left:auto;color:#667791;font-size:14px}
main{width:680px;margin:38px 0 30px 54px}
small{font-size:12px;font-weight:730;text-transform:uppercase;letter-spacing:1.75px;color:#425fc1}
h1{font-size:40px;font-weight:690;margin:6px 0 23px;line-height:1.14;letter-spacing:-1.85px}
h2{font-size:19px;letter-spacing:-.58px;margin:0;padding:19px 24px;font-weight:660}
aside{display:flex;gap:32px;margin-bottom:23px;background:#173666;border-radius:17px;padding:20px 26px;color:white;box-shadow:0 5px 15px #1e40700a}
aside div{flex:1}
aside div+div{border-left:1px solid #ffffff36;padding-left:28px}
aside em{font-size:14px;font-style:normal;font-weight:480;color:#d4e4ff}
aside strong{display:block;font-size:32px;line-height:1.1;margin-top:5px;font-weight:625;letter-spacing:-.9px}
aside div:last-child strong{color:#8df2d4}
section,figure{background:white;border:1px solid #d9e3f0;border-radius:17px;box-shadow:0 4px 15px #3e537609}
table{width:100%;border-spacing:0;font-size:15px;text-align:right}
th{height:36px;font-size:13px;font-weight:600;background:#f6f8fc;color:#526682;border-top:1px solid #e5eaf2}
th,td{padding:0 23px;white-space:nowrap}
td{height:43px;border-top:1px solid #e9edf4;color:#39516a}
tbody tr:last-child td{height:49px;padding-bottom:6px}
tr>*:first-child{text-align:left}
tbody tr>*:first-child{color:#152944;font-weight:550}
.stock td:last-child{font-weight:620;color:#1b3c70}
i{display:inline-block;width:90px;vertical-align:middle;height:7px;margin-right:15px;border-radius:8px;background:linear-gradient(to right,var(--fill) var(--pct),#e8eef9 var(--pct))}
.freight tr>*:nth-child(2),.freight tr>*:nth-child(3),.adjust tr>*:nth-child(2),.adjust tr>*:nth-child(3){text-align:left}
.tag{display:inline-flex;align-items:center;gap:6px;border-radius:6px;padding:4px 10px;font-size:13px;font-weight:570;background:#f3ecfd;color:#723c99}
.tag:before{content:'';width:6px;height:6px;background:currentColor;border-radius:50%}
.tag.Rail{background:#e2f8f2;color:#117660}
.tag.Sea{background:#e9f1ff;color:#315ec3}
article{display:flex;gap:18px;margin-bottom:18px}
article section{flex:1;min-width:0}
.compact th,.compact td{padding-inline:13px}
.compact th:first-child,.compact td:first-child{padding-left:19px}
.compact th:last-child,.compact td:last-child{padding-right:19px}
.compact td{font-size:14px}
body:not(.pick) nav span{margin-right:492px}
.merges main{margin-top:24px}
.merges .grouped td{height:40px}
.merges .grouped tr:last-child td{height:46px}
.merges figure{margin-bottom:16px}
.pick main{margin:61px auto 0;width:1120px}
.pick article{gap:28px}
.pick h1{font-size:46px;margin:8px 0 36px}
.pick h2{padding:25px 24px;font-size:21px}
.pick section{padding:0 14px 14px}
.pick .compact td,.pick .compact th{font-size:17px;height:57px;padding-inline:24px}
.pick .compact th{font-size:15px;height:48px}
.pick nav{height:95px}
figure{margin:0 0 18px;padding:17px 24px 39px}
.legend{display:flex;font-size:13px;gap:20px;align-items:center;color:#455f76}
.legend b{margin-right:auto;font-size:17px;font-weight:640;color:#14263f}
.legend span:before{content:'';background:#4561ce;width:9px;height:9px;display:inline-block;border-radius:50%;margin-right:6px}
.legend span+span:before{background:#38b399}
.bars{display:flex;align-items:end;justify-content:space-around;height:106px;background:repeating-linear-gradient(0deg,#edf1f7,#edf1f7 1px,transparent 1px,transparent 33px)}
.bars>div{display:flex;gap:4px;align-items:end;position:relative}
.bars>div>div{width:24px;background:#4561ce;border-radius:5px 5px 0 0}
.bars>div>div+div{background:#38b399}
.bars label{position:absolute;top:calc(100% + 9px);font-size:13px;color:#435b79;width:100%;text-align:center}
.grouped th{text-align:center;background:#f0f4fc}
.grouped th[colspan]{background:#e8effe;color:#2c5097}
.grouped th[colspan]:last-child{background:#def7ef;color:#176855}
.grouped tr:last-child th{text-align:right}
.grouped th[rowspan]{text-align:left}
.grouped tbody tr>*:nth-child(2),.grouped tbody tr>*:nth-child(4),.grouped th[colspan]{border-left:1px solid #e5ecf6}
.sheets article td{height:43px}
.sheets h1{font-size:37px}
</style><body class="${sample}">
<nav><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#18376a" d="M1 22l15 8 15-8-15-8z"/><path fill="#3ba990" d="M1 16l15 8 15-8-15-8z"/><path fill="#4565da" d="M1 10l15 8 15-8-15-8z"/></svg><strong>Stockroom</strong><em>Operations reports</em><span>Sample data</span></nav>
<main>${report(sample)}</main></body></html>`
}
