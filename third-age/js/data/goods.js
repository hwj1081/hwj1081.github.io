// 특산 (M14): 성마다 하나. 그 성을 하나라도 가지면 세력 전체가 효과를 본다(같은 특산은 겹치지 않는다).
// 교역: 우호·동맹 세력이 가진 특산 가운데 우리에게 없는 것마다 매달 금이 들어온다.
export const GOODS = {
  grain: { name: '곡식', icon: '🌾', desc: '식량 수입 +10%' },
  fish: { name: '물고기', icon: '🐟', desc: '식량 수입 +6%' },
  horse: { name: '말', icon: '🐎', desc: '기병이 주는 피해 +6%' },
  iron: { name: '철', icon: '⚒', desc: '장비 만들기·강화 금 −20%' },
  timber: { name: '목재', icon: '🪵', desc: '건물 짓는 금 −15%' },
  stone: { name: '석재', icon: '🧱', desc: '수비대 상한 +10%' },
  gem: { name: '보석', icon: '💎', desc: '금 수입 +8%' },
  wine: { name: '술', icon: '🍷', desc: '모든 성 민심 매달 +1' },
  herb: { name: '약초', icon: '🌿', desc: '부상이 한 달 더 빨리 낫는다' },
  fur: { name: '모피', icon: '🧥', desc: '징병량 +10%' },
};
export const CITY_GOOD = {
  'minas-tirith': 'stone', osgiliath: 'fish', 'dol-amroth': 'fish', pelargir: 'grain', 'henneth-annun': 'herb',
  edoras: 'horse', 'helms-deep': 'stone', aldburg: 'horse', dunharrow: 'herb',
  rivendell: 'herb', fornost: 'fur', lothlorien: 'timber', 'woodland-realm': 'wine', rhosgobel: 'herb',
  erebor: 'gem', 'iron-hills': 'iron', dale: 'grain', esgaroth: 'fish', carrock: 'fur',
  'barad-dur': 'iron', 'minas-morgul': 'stone', morannon: 'iron', 'dol-guldur': 'timber', 'cirith-ungol': 'stone',
  orthanc: 'iron', dunland: 'fur', umbar: 'fish', 'near-harad': 'gem', rhun: 'horse', khand: 'iron',
  bree: 'wine', hobbiton: 'grain', 'grey-havens': 'timber',
};
export const TRADE_PER_GOOD = 10, TRADE_PER_PARTNER = 5;
