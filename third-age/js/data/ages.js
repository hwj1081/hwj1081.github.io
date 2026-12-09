// 나이와 수명 (3018년 기준). 엘프·마이아·망령·엔트·짐승은 늙지 않는다.
// [나이, 수명]. 수명을 넘기면 해마다 세상을 떠날 확률이 커진다.
export const AGES = {
  denethor: [88, 100], boromir: [41, 75], faramir: [36, 120], imrahil: [63, 100], beregond: [40, 72], hirluin: [52, 72], angbor: [50, 72],
  theoden: [70, 78], eomer: [27, 93], eowyn: [24, 90], theodred: [40, 72], erkenbrand: [56, 75], gamling: [62, 74], grimbold: [48, 72], elfhelm: [50, 74],
  halbarad: [70, 150], brand: [60, 78], bard2: [30, 80], grimbeorn: [50, 85], 'lake-master': [52, 70],
  mouth: [70, 120], grima: [45, 70], broga: [42, 70],
  surad: [55, 72], ankar: [40, 70], tark: [38, 70], kuzam: [45, 70], zamira: [33, 72],
  borgast: [52, 72], ulfang: [48, 70], karden: [36, 70], iret: [34, 70], osto: [44, 70],
  aragorn: [87, 210], beorn: [110, 150],
  forlong: [70, 80], hama: [50, 70], mablung: [40, 90], ghan: [60, 80], bilbo: [128, 131], bofur: [180, 250], hasharin: [40, 70], lugdush: [20, 60],
  frodo: [50, 120], sam: [38, 102], merry: [36, 102], pippin: [28, 104], gollum: [589, 999],
  dain: [252, 262], gimli: [139, 262], gloin: [235, 255], dwalin: [249, 340], thorin3: [64, 250],
};
const AGELESS = new Set(['elf', 'maia', 'wraith', 'ent', 'beast']);
const DEFAULT = { man: [45, 72], orc: [35, 80], hobbit: [40, 100], dwarf: [120, 250] };

export function ageOf(id, race) {
  if (AGELESS.has(race)) return null;
  return AGES[id] || DEFAULT[race] || null;
}
