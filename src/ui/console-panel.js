export const psOptions = g =>
  '<section class="stack psOptions"><div class="row space"><h3>PS5 Slim</h3><span class="flag">竖放</span></div>' +
  '<div class="switches">' +
  [
    ['digital', '数字版'],
    ['disc', '光驱版'],
  ]
    .map(
      ([key, label]) =>
        '<button data-set="psEdition" data-val="' +
        key +
        '" aria-pressed="' +
        ((g.psEdition || 'digital') === key) +
        '">' +
        label +
        '</button>',
    )
    .join('') +
  '</div>' +
  '<small>原机身宽 ' +
  (g.psEdition === 'disc' ? 96 : 80) +
  ' × 深 216 × 高 358 mm。竖放支架另计，外径约 146 mm。</small>' +
  '<div class="pair"><button class="outlined" data-action="psFront">近看正面</button><button class="outlined" data-action="psBack">查看背面</button></div></section>'
