// A4 with physical SVG units. This sample only represents the free opening in the insert.
export function fitPaper(g) {
  const bore = Number(g.bore),
    clear = Number(g.clear),
    plug = Number(g.plugDia)
  const words =
    plug > 0
      ? '插头所需直径 ' + plug + ' mm　' + (clear > plug ? '还需用实物验证' : '空间不足，请换规格再试')
      : '插头尺寸尚未填写'
  const ticks = Array.from(
    { length: 101 },
    (_, i) =>
      '<path d="M ' + (17 + i) + ' 54 v -' + (i % 10 === 0 ? 4 : i % 5 === 0 ? 2.5 : 1.3) + '" />',
  ).join('')
  const scale = Array.from(
    { length: 11 },
    (_, i) => '<text text-anchor="middle" x="' + (17 + i * 10) + '" y="59">' + 10 * i + '</text>',
  ).join('')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>桌面布局规划 · 护圈净口试穿纸样 ${clear} mm</title>
 <style>
 @page{size:210mm 297mm;margin:0}
 *{box-sizing:border-box}body{margin:0;background:#e8eeec;color:#203735;font:15px system-ui,sans-serif}
 aside{display:flex;align-items:center;justify-content:space-between;gap:10px;max-width:210mm;margin:16px auto;padding:0 12px;line-height:1.5}
 button{font:inherit;border:0;border-radius:10px;background:#065f53;color:#fff;padding:11px 17px;white-space:nowrap;cursor:pointer}
 svg{display:block;margin:0 auto 3rem;max-width:100%;height:auto;box-shadow:0 2px 14px #0001;background:#fff;font-family:'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',system-ui,sans-serif;font-size:4px;fill:#203735}
 @media print{html,body{width:210mm;height:297mm;background:white;margin:0}aside{display:none}svg{max-width:none;width:210mm;height:297mm;margin:0;box-shadow:none;print-color-adjust:exact;-webkit-print-color-adjust:exact}}
 </style></head><body>
 <aside>用 A4 纸按 100% 原大打印。关闭「适应纸张」和页眉页脚。<button onclick="window.print()">打印纸样</button></aside>
 <svg role="img" aria-label="护圈净径试穿纸样，净径 ${clear} 毫米" width="210mm" height="297mm" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">
 <rect width="210" height="297" fill="white"/>
 <path stroke="#10675a" stroke-width=".8" d="M15 15 H195"/>
 <g fill="#10675a" font-size="3.7" font-weight="600"><text x="15" y="23">桌面布局规划　 /　 右侧立板</text><text x="195" y="23" text-anchor="end">A4　 ·　 1 ∶ 1</text></g>
 <text x="15" y="37" font-size="8.1" font-weight="700">护圈净口试穿纸样</text>
 <text x="195" y="36" font-weight="600" text-anchor="end" fill="#a04a19">仅供试穿，不能用于钻孔定位</text>
 <text x="15" y="46">先用直尺检查下方标尺。起点到终点应为 100 mm，长度不符请重新打印。</text>
 <g fill="none" stroke="#203735" stroke-width=".23"><path d="M17 54 H117"/>${ticks}</g><g font-size="3.05">${scale}</g>
 <text x="195" y="56" text-anchor="end" font-weight="600" fill="#10675a">校准线　100 mm</text>
 <rect x="15" y="66" width="180" height="108" rx="3" stroke="#b6c6c2" stroke-width=".28" fill="none"/>
 <circle id="clearDiameter" cx="64" cy="120" r="${clear / 2}" fill="#f2f8f5" stroke="#0b564c" stroke-width=".32" stroke-dasharray="2 1"/>
 <g text-anchor="middle" fill="#0b564c"><text x="64" y="119" font-size="4.9" font-weight="600">Ø ${clear}</text><text x="64" y="126" font-size="3.5">沿虚线剪下</text></g>
 <path d="M109 76 V164" stroke="#d3dfdb" stroke-width=".27"/>
 <g font-size="3.9" fill="#4d635f"><text x="117" y="84">安装护圈后的过线净径</text><text x="117" y="115">模型的侧板开孔直径</text><text x="117" y="147">两者不同，请核对实物。</text><text x="117" y="155">若有盖板，按实际可用开口试穿。</text></g>
 <text x="117" y="99" font-size="9.4" font-weight="650" fill="#0b6255">${clear} mm</text>
 <text x="117" y="127" font-size="6.8" font-weight="600">${bore} mm</text>
 <text x="15" y="188" font-size="5.6" font-weight="650">带上要用的线，试一次完整穿线</text>
 <text x="15" y="199">1　沿圆形虚线剪开硬纸板，复量净径。可叠加纸板，模拟侧板和护圈的实际厚度。</text>
 <text x="15" y="209">2　设备断电并拔下线后，先试最大插头。保留已穿过的线，逐根尝试 DP、电源和 USB。</text>
 <text x="15" y="219">3　把纸样放在预计位置，试着转弯和拔插。拉开抽屉，检查琴罩和线夹是否挤线。</text>
 <rect x="15" y="231" width="180" height="28" rx="2.5" fill="#edf5f1"/>
 <text x="20" y="241" font-weight="600">本次试摆　·　${words}</text>
 <text x="20" y="252">实测板厚　________ mm　　　琴桌净缝　________ cm　　　最粗插头　________ mm</text>
 <path stroke="#acc2ba" stroke-width=".28" d="M15 268 H195"/>
 <text x="15" y="277" fill="#455d59" font-size="3.65">纸样只能帮助排查插头大小。板芯、承重、滑轨和连接件位置，需请家具师傅现场确认。</text>
 </svg></body></html>`
}
