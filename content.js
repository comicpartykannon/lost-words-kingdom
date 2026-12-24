// 怪物（CAST）與地點（PLACES）的外觀和位置。單字與台詞在 words.js，三張地圖的道路與動態在 maps.js。
// way：over 是在地上滾的球（跳過），under 是從空中飛來的球（蹲下）。
// 換怪物：在 art/<名稱>/ 放 monster、faces、item 三張圖，這裡加一筆，再把地點的 cast 指過去。
export const CAST = {
  tea: { way: 'over', art: { size: [543, 345], heart: [-.02, .54], face: [.2127, .4391, .5994, .7725], item: [270, 240], earL: [.30, .14, .46, 1.3], earR: [.62, .76, .39, 1.3], pivL: [-.23, .62], pivR: [.17, .60], top: [2, 0, 0], tail: [2, 3], steam: [[-40, 318], [44, 300]], itemSteam: [-26, 205], ball: [1, 1, 1], ballName: '毛線球' } },
  fruit: { way: 'over', art: { size: [361, 350], heart: [0, .42], face: [0.331, 0.3606, 0.777, 0.5955], item: [240, 247], earL: [.33, .15, .26, .60], earR: [.80, .92, .30, .72], pivL: [-.23, .58], pivR: [.30, .66], top: [.80, .06, 0], tail: [2, 3], steam: [], ball: [1.35, .60, .60], ballName: '紅毛線球' } },
  umbrella: { way: 'over', art: { size: [384, 388], heart: [-.05, .36], face: [0.2469, 0.3281, 0.6676, 0.5195], item: [285, 290], earL: [.27, .14, .20, .56], earR: [.62, .72, .20, .55], pivL: [-.22, .55], pivR: [.14, .54], top: [.62, .035, 0], tail: [.82, 1], steam: [], ball: [.72, 1.02, 1.3], ballName: '藍毛線球' } },
  book: { way: 'under', art: { size: [386, 385], heart: [-.03, .38], face: [0.3333, 0.4036, 0.7652, 0.6999], item: [320, 257], earL: [.27, .12, .28, .60], earR: [.77, .88, .30, .60], pivL: [-.22, .58], pivR: [.27, .60], top: [.66, .07, 1], tail: [2, 3], steam: [], ball: [1.12, .84, 1.25], ballName: '紙球' } },
  lamp: { way: 'under', art: { size: [414, 385], heart: [-.10, .36], face: [0.2744, 0.4038, 0.6139, 0.5673], item: [235, 285], earL: [.28, .14, .26, .60], earR: [.52, .62, .26, .60], pivL: [-.24, .58], pivR: [.06, .58], top: [.56, .03, 0], tail: [.72, 1], steam: [], ball: [1.5, 1.32, .92], ballName: '光球' } },
};
// tier：屬於哪一級的地圖；cast：現在由誰登場；prop：戰鬥場景裡的地標大小；map：在大地圖上的座標（原圖像素，y 向下）
export const PLACES = {
  tea: { name: '茶會花園', tier: 1, cast: 'tea', blanks: [3, 1, 4, 2, 5, 0], light: { chill: [1, 1, 1], warm: [1, 1, 1], lamp: 0, bow: 0 }, weather: 'leaf',
    map: { node: 'T', pin: [412, 176], zone: [205, 200, 330, 225], item: [163, 252, 56] } },
  fruit: { name: '果子市集', tier: 1, cast: 'fruit', blanks: [1, 4, 2, 0, 3], prop: [400, 248], light: { chill: [1.02, 1.03, .96], warm: [1.08, 1.05, .94], lamp: 0, bow: 0 }, weather: 'autumn',
    map: { node: 'F', pin: [640, 296], zone: [600, 372, 172, 128], item: [728, 418, 34] } },
  umbrella: { name: '雨滴溪橋', tier: 1, cast: 'umbrella', blanks: [2, 5, 0, 7, 4, 1, 6, 3], prop: [420, 233], light: { chill: [.80, .90, 1.02], warm: [.98, 1.04, 1.06], lamp: 0, bow: 1 }, weather: 'rain',
    map: { node: 'U', pin: [1482, 446], zone: [1430, 590, 330, 270], item: [1236, 474, 60] } },
  book: { name: '藤蔓書屋', tier: 1, cast: 'book', blanks: [1, 3, 0, 2], prop: [370, 303], light: { chill: [.90, .90, 1.06], warm: [1, .91, 1.07], lamp: .35, bow: 0 }, weather: 'page',
    map: { node: 'B', pin: [1436, 124], zone: [1490, 165, 235, 168], item: [1426, 268, 44] } },
  lamp: { name: '燈火小徑', tier: 1, cast: 'lamp', blanks: [1, 3, 0, 2], prop: [125, 276], light: { chill: [.52, .60, .80], warm: [.68, .61, .74], lamp: 1, bow: 0 }, weather: 'firefly',
    map: { node: 'L', pin: [1290, 150], zone: [1265, 225, 118, 130], item: [1238, 300, 38] } },
  market: { name: '蘑菇市集', tier: 2, cast: 'fruit', prop: [330, 299], light: { chill: [1, 1, 1], warm: [1.05, 1.02, .95], lamp: 0, bow: 0 }, weather: 'autumn',
    map: { node: 'M', pin: [600, 316], zone: [655, 385, 205, 132], item: [752, 456, 34] } },
  amber: { name: '琥珀石圈', tier: 2, cast: 'tea', prop: [350, 258], light: { chill: [1, 1, 1], warm: [1.04, 1, .96], lamp: 0.45, bow: 0 }, weather: 'autumn',
    map: { node: 'A', pin: [196, 330], zone: [230, 185, 225, 150], item: [372, 262, 46] } },
  brook: { name: '楓溪木橋', tier: 2, cast: 'umbrella', prop: [430, 214], light: { chill: [.86, .93, 1.02], warm: [1, 1.02, 1.02], lamp: 0, bow: 1 }, weather: 'rain',
    map: { node: 'K', pin: [1520, 470], zone: [1340, 575, 262, 170], item: [1102, 478, 46] } },
  tree: { name: '樹屋書房', tier: 2, cast: 'book', prop: [350, 299], light: { chill: [.94, .92, 1.04], warm: [1.02, .96, 1], lamp: 0.45, bow: 0 }, weather: 'page',
    map: { node: 'H', pin: [1455, 96], zone: [1472, 190, 228, 172], item: [1398, 322, 42] } },
  ruins: { name: '山丘遺跡', tier: 2, cast: 'lamp', prop: [420, 213], light: { chill: [.84, .86, .98], warm: [1.02, .95, .93], lamp: 0.5, bow: 0 }, weather: 'autumn',
    map: { node: 'R', pin: [1112, 112], zone: [1000, 96, 192, 112], item: [1112, 166, 28] } },
  lotus: { name: '蓮花池橋', tier: 3, cast: 'umbrella', prop: [420, 251], light: { chill: [.95, .98, 1.02], warm: [1, 1.02, 1.04], lamp: 0, bow: 1 }, weather: 'rain',
    map: { node: 'B', pin: [1200, 466], zone: [1310, 625, 258, 165], item: [968, 612, 52] } },
  moon: { name: '月光祭壇', tier: 3, cast: 'tea', prop: [420, 247], light: { chill: [1, 1, 1], warm: [1.02, 1, 1.02], lamp: 0.5, bow: 0 }, weather: 'star',
    map: { node: 'L', pin: [128, 336], zone: [228, 168, 212, 142], item: [372, 240, 40] } },
  cave: { name: '水晶洞窟', tier: 3, cast: 'lamp', prop: [300, 313], light: { chill: [.92, .94, 1.04], warm: [1, .97, 1.04], lamp: 0.6, bow: 0 }, weather: 'star',
    map: { node: 'C', pin: [1562, 298], zone: [1558, 372, 158, 128], item: [1486, 482, 34] } },
  orrery: { name: '星象浮島', tier: 3, cast: 'fruit', float: 86, prop: [330, 238], light: { chill: [1, 1, 1], warm: [1.03, 1, 1], lamp: 0.45, bow: 0 }, weather: 'star',
    map: { node: 'O', pin: [1288, 92], zone: [1392, 112, 172, 132], item: [1452, 156, 24] } },
  dome: { name: '星空天文台', tier: 3, cast: 'book', prop: [470, 273], light: { chill: [1, 1, 1], warm: [1.02, 1, 1.02], lamp: 0.5, bow: 0 }, weather: 'star',
    map: { node: 'D', pin: [858, 186], zone: [862, 238, 352, 212], item: [944, 452, 44] } },
};
for (const p of Object.values(PLACES)) { p.way = CAST[p.cast].way; p.art = { ...CAST[p.cast].art, prop: p.prop }; }
export const ORDERS = [null, ...[1, 2, 3].map(t => Object.keys(PLACES).filter(id => PLACES[id].tier === t))];   // 每一級的建議順序

// 每個字母的干擾選項：長得像，或聽起來像
export const CONFUSE = { A: 'ER', B: 'DP', C: 'BP', D: 'BO', E: 'FA', F: 'TE', G: 'CO', H: 'NK', I: 'LJ', J: 'IU', K: 'HX', L: 'IT', M: 'NW', N: 'MH', O: 'UQ', P: 'BR', Q: 'OG', R: 'PB', S: 'ZC', T: 'FL', U: 'OV', V: 'UW', W: 'MV', X: 'KZ', Y: 'VJ', Z: 'SX' };

// 節奏：蓄力與閃避秒數依輸入方式分開調整，手機點選比鍵盤慢，不共用同一組數字。
export const LEVELS = {
  easy:  { name: '輕鬆', note: '不會受傷，缺的字母比較少', damage: false, blanks: 1, charge: { keys: 26, touch: 32 }, dodge: { keys: 9, touch: 12 }, extra: 0 },
  auto:  { name: '自動', note: '依你的表現調整',           damage: true,  blanks: 2, charge: { keys: 17, touch: 24 }, dodge: { keys: 5, touch: 7.5 }, extra: 2 },
  brave: { name: '挑戰', note: '缺的字母更多，節奏更快',   damage: true,  blanks: 4, charge: { keys: 11, touch: 17 }, dodge: { keys: 3.4, touch: 5.4 }, extra: 2 },
};

export const HERO_FACES = {"idle": [0.6455, 0.5232, 0.7864, 0.6914], "walk": [0.617, 0.5155, 0.758, 0.6836], "run": [0.6273, 0.5199, 0.7682, 0.6881], "cast": [0.6364, 0.5265, 0.7773, 0.6947], "hide": [0.5966, 0.3374, 0.7375, 0.5055]};
