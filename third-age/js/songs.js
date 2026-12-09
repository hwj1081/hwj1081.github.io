// 배경음악 악보. 모두 이 게임을 위해 새로 지은 곡이다(영화 음악의 선율을 옮기지 않았다).
// 분위기만 참고했다: 호른의 부름, 현악 화음, 합창, 켈트풍 피리와 바이올린, 세력마다 다른 선법.
//
// prog: 마디마다 화음 하나 (예 'Dm', 'Bb', 'A', 'Esus')
// theme: 선율. "음이름옥타브:박" 을 띄어 쓴다. '-'는 쉼표. '|'는 읽기 편하라고 넣은 마디 줄(무시)
// parts: 한 바퀴(prog 길이)마다 차례로 돌아가는 편성
//   lead 선율 악기, oct 옥타브 이동(반음), pad 화음 악기, bass 'hold' | 'pulse' | 'ost'(8분 반복),
//   arp 'harp' 펼침화음, perc 타악 무늬, bell 종소리
export const SONGS = {
  // 표지: 영웅적인 부름 (D, 믹소리디아 빛깔)
  title: {
    bpm: 70, meter: 4,
    prog: 'D D G D Bm G A A Bb C D D G A D D',
    theme: `D4:2 A4:1.5 G4:.5 | F#4:1 E4:1 D4:2 | B4:1.5 A4:.5 G4:1 B4:1 | A4:4 |
            D5:1.5 C#5:.5 B4:1 F#4:1 | G4:1 A4:1 B4:2 | A4:1.5 G4:.5 E4:1 C#4:1 | A4:3 -:1 |
            F4:2 Bb4:1.5 A4:.5 | G4:1 E4:1 C5:2 | A4:1.5 F#4:.5 D4:1 E4:1 | F#4:3 -:1 |
            G4:1.5 A4:.5 B4:1 D5:1 | C#5:1.5 B4:.5 A4:2 | D5:2 A4:1 F#4:1 | D5:3 -:1`,
    parts: [
      { lead: 'horn', pad: 'strings', bass: 'hold', perc: 'timp' },
      { lead: 'choir', pad: 'strings', bass: 'hold', arp: 'harp' },
      { lead: 'whistle', oct: 12, pad: 'choir', arp: 'harp' },
    ],
  },
  // 곤도르·데일: 장중한 단조, 백색 도시의 위엄
  realm: {
    bpm: 62, meter: 4,
    prog: 'Dm Bb F C Dm Gm A A Bb F Gm Dm Bb C Dm Dm',
    theme: `A4:2 D5:1 E5:1 | F5:2 D5:1 Bb4:1 | C5:2 A4:1 F4:1 | G4:1 A4:1 E4:2 |
            D4:1 F4:1 A4:1.5 G4:.5 | Bb4:2 A4:1 G4:1 | A4:1.5 G4:.5 F4:1 E4:1 | C#4:1 E4:1 A4:2 |
            D5:2 F5:1 D5:1 | C5:3 A4:1 | Bb4:1.5 A4:.5 G4:1 D5:1 | A4:4 |
            F4:1 G4:1 Bb4:1.5 A4:.5 | G4:1 C5:1 E5:2 | D5:1.5 C5:.5 A4:1 F4:1 | D4:3 -:1`,
    parts: [
      { lead: 'cello', oct: -12, pad: 'strings', bass: 'hold' },
      { lead: 'horn', pad: 'strings', bass: 'pulse', perc: 'timp' },
      { lead: 'whistle', oct: 12, pad: 'strings', arp: 'harp', bass: 'hold' },
      { lead: null, pad: 'choir', arp: 'harp', bass: 'hold' },
    ],
  },
  // 로한: 말 달리는 3박, 도리아 선법의 바이올린
  rohan: {
    bpm: 88, meter: 3,
    prog: 'Dm C Dm Dm Bb C Dm Dm F C Dm Am Bb C Dm Dm',
    theme: `D5:1 E5:.5 F5:.5 A5:1 | G5:1.5 F5:.5 E5:1 | F5:1 E5:.5 D5:.5 C5:1 | D5:3 |
            F5:1 G5:.5 F5:.5 D5:1 | E5:1 G5:1 C5:1 | D5:1 A4:1 C5:.5 B4:.5 | A4:3 |
            A4:1 C5:.5 D5:.5 F5:1 | E5:1.5 D5:.5 C5:1 | D5:1 F5:1 A5:1 | G5:1 E5:1 C5:1 |
            D5:1.5 E5:.5 F5:1 | E5:1 C5:1 G4:1 | A4:1 C5:1 E5:1 | D5:3`,
    parts: [
      { lead: 'fiddle', oct: -12, pad: 'strings', bass: 'pulse', perc: 'gallop' },
      { lead: 'horn', oct: -12, pad: 'strings', bass: 'pulse', perc: 'timp' },
      { lead: 'fiddle', pad: 'strings', arp: 'harp', bass: 'pulse', perc: 'gallop' },
      { lead: null, pad: 'strings', arp: 'harp', bass: 'hold' },
    ],
  },
  // 요정(깊은골·로리엔·어둠숲): 느린 합창과 하프, 도리아의 밝은 6음
  elves: {
    bpm: 54, meter: 4,
    prog: 'Em A G D C D Em Em C G D Am Em A Em Em',
    theme: `B4:2 E5:1 F#5:1 | G5:2 F#5:1 E5:1 | D5:2 B4:2 | A4:3 F#4:1 |
            G4:2 C5:1 B4:1 | A4:2 D5:2 | E5:4 | B4:4 |
            E5:2 G5:2 | D5:2 B4:2 | A4:1 D5:1 F#5:2 | E5:2 C5:2 |
            B4:1.5 C5:.5 B4:1 G4:1 | A4:1 C#5:1 E5:2 | G5:2 F#5:1 D5:1 | E5:4`,
    parts: [
      { lead: 'choir', pad: 'strings', arp: 'harp' },
      { lead: 'whistle', pad: 'choir', arp: 'harp', bell: true },
      { lead: null, pad: 'choir', arp: 'harp', bell: true },
    ],
  },
  // 난쟁이(에레보르): 낮은 남성 합창, 모루 소리
  dwarf: {
    bpm: 58, meter: 4,
    prog: 'Dm Dm C Dm Bb C Dm Dm Gm Dm C Am Bb C Dm Dm',
    theme: `D4:2 F4:1 E4:1 | D4:1 A3:1 D4:2 | E4:2 G4:1 F4:1 | F4:1 E4:1 D4:2 |
            F4:2 D4:1 F4:1 | G4:1.5 F4:.5 E4:1 C4:1 | D4:1 E4:1 F4:1 E4:1 | D4:4 |
            G4:2 Bb4:1 A4:1 | F4:2 A4:2 | G4:1 E4:1 C4:2 | E4:2 A4:2 |
            F4:1.5 G4:.5 F4:1 D4:1 | E4:1 G4:1 C5:2 | A4:1 F4:1 E4:1 C#4:1 | D4:4`,
    parts: [
      { lead: 'choir', oct: -12, vowel: 'o', pad: 'strings', bass: 'hold', perc: 'anvil' },
      { lead: 'horn', oct: -12, pad: 'strings', bass: 'pulse', perc: 'timp' },
      { lead: null, pad: 'choir', vowel: 'o', bass: 'hold', perc: 'anvil' },
    ],
  },
  // 호빗 영주: 3박 춤곡, 피리와 바이올린 (D 장조)
  shire: {
    bpm: 100, meter: 3,
    prog: 'D G D A D G A D G D Em A D G A D',
    theme: `F#5:.5 A5:.5 B5:.5 A5:.5 F#5:1 | G5:.5 B5:.5 D6:1 B5:1 | A5:1 F#5:.5 E5:.5 D5:1 | E5:2 -:1 |
            F#5:.5 A5:.5 D6:1 C#6:.5 B5:.5 | B5:1 G5:1 E5:1 | A5:.5 G5:.5 F#5:.5 E5:.5 C#5:1 | D5:3 |
            B5:1 D6:.5 B5:.5 G5:1 | A5:1 F#5:1 D5:1 | G5:.5 F#5:.5 E5:1 B4:1 | C#5:1 E5:1 A5:1 |
            F#5:1.5 E5:.5 D5:1 | B4:1 D5:1 G5:1 | E5:.5 F#5:.5 G5:.5 F#5:.5 E5:1 | D5:3`,
    parts: [
      { lead: 'whistle', oct: -12, arp: 'pluck', bass: 'pulse', perc: 'frame' },
      { lead: 'fiddle', oct: -12, arp: 'pluck', bass: 'pulse', perc: 'frame' },
      { lead: null, pad: 'strings', arp: 'harp', bass: 'hold' },
    ],
  },
  // 모르도르·아이센가드: 5박의 행진, 프리지아 선법과 삼전음
  shadow: {
    bpm: 84, meter: 5,
    prog: 'Cm Cm Db Cm Cm Cm Gb Cm',
    theme: `C4:2 C4:1 Db4:1 C4:1 | Eb4:2 Db4:1 C4:2 | F4:2 Eb4:1 Db4:1 C4:1 | C4:5 |
            G4:2 Ab4:1 G4:1 F#4:1 | G4:3 Eb4:2 | Gb4:2 F4:1 Eb4:1 Db4:1 | C4:5`,
    parts: [
      { lead: null, pad: 'choir', vowel: 'o', bass: 'ost', perc: 'war' },
      { lead: 'horn', oct: -12, pad: 'strings', bass: 'ost', perc: 'war' },
      { lead: 'choir', oct: -12, vowel: 'o', pad: 'strings', bass: 'ost', perc: 'war' },
      { lead: 'horn', pad: 'choir', vowel: 'o', bass: 'ost', perc: 'war' },
      { lead: null, pad: 'strings', bass: 'hold', perc: 'anvil' },
    ],
  },
  // 하라드·룬: 사막의 피리, 프리지아 장조 빛깔, 손북
  south: {
    bpm: 90, meter: 4,
    prog: 'E E Dm E E F E E',
    theme: `E4:1 F4:.5 G#4:.5 A4:2 | G#4:1 F4:1 E4:2 | F4:1 A4:1 D5:1 C5:1 | B4:2 G#4:1 F4:1 |
            E4:.5 F4:.5 G#4:.5 B4:.5 C5:2 | C5:1 B4:1 A4:2 | G#4:1 A4:1 F4:1 G#4:1 | E4:4`,
    parts: [
      { lead: 'reed', bass: 'hold', perc: 'hand' },
      { lead: 'reed', oct: 12, pad: 'strings', bass: 'pulse', perc: 'hand' },
      { lead: null, pad: 'strings', bass: 'hold', perc: 'hand' },
      { lead: 'horn', oct: -12, bass: 'pulse', perc: 'war' },
    ],
  },
  // 자유 진영의 전투: 현의 8분 반복 위로 금관
  battle: {
    bpm: 124, meter: 4,
    prog: 'Dm Dm Bb C Dm Dm Bb A',
    theme: `D4:.75 D4:.25 A4:1 G4:1 F4:1 | E4:1 F4:1 D4:2 | F4:.75 F4:.25 Bb4:1 A4:1 G4:1 | G4:1 A4:.5 G4:.5 E4:2 |
            A4:.75 A4:.25 D5:1 C5:1 A4:1 | Bb4:1 A4:1 F4:2 | G4:1 Bb4:1 D5:1 F5:1 | E5:2 C#5:2`,
    parts: [
      { lead: null, pad: 'strings', bass: 'ost', perc: 'battle' },
      { lead: 'horn', pad: 'strings', bass: 'ost', perc: 'battle' },
      { lead: 'choir', oct: 12, pad: 'strings', bass: 'ost', perc: 'battle' },
      { lead: 'horn', oct: 12, pad: 'choir', bass: 'ost', perc: 'battle' },
    ],
  },
  // 어둠 진영의 전투
  battleDark: {
    bpm: 116, meter: 4,
    prog: 'Cm Cm Ab G Cm Cm Db G',
    theme: `C4:1 C4:.5 Db4:.5 C4:1 G3:1 | Eb4:1 D4:1 C4:2 | Ab3:1 C4:1 Eb4:1 D4:1 | G3:2 B3:2 |
            C4:.5 C4:.5 Eb4:1 G4:1 F#4:1 | G4:2 Eb4:2 | Db4:1 F4:1 Ab4:1 G4:1 | G4:2 B3:2`,
    parts: [
      { lead: null, pad: 'choir', vowel: 'o', bass: 'ost', perc: 'war' },
      { lead: 'horn', pad: 'strings', bass: 'ost', perc: 'war' },
      { lead: 'choir', vowel: 'o', pad: 'strings', bass: 'ost', perc: 'war' },
    ],
  },
  // 사건: 조용한 합창과 피리 (A 단조)
  event: {
    bpm: 52, meter: 4,
    prog: 'Am F C G Am F E E',
    theme: `E5:2 A4:1 B4:1 | C5:2 A4:2 | G4:1 C5:1 E5:2 | D5:3 B4:1 |
            C5:1 B4:1 A4:2 | F4:1 A4:1 C5:2 | B4:2 G#4:2 | E4:4`,
    parts: [
      { lead: null, pad: 'choir', arp: 'harp' },
      { lead: 'whistle', pad: 'strings', arp: 'harp' },
      { lead: 'choir', pad: 'strings', bell: true },
    ],
  },
  // 슬픈 엔딩
  lament: {
    bpm: 48, meter: 4,
    prog: 'Dm Bb Gm A Dm F Gm A',
    theme: `A4:3 G4:1 | F4:2 D4:2 | G4:2 Bb4:1 A4:1 | E4:4 |
            D4:2 F4:1 A4:1 | C5:2 A4:2 | G4:1.5 F4:.5 E4:1 D4:1 | C#4:4`,
    parts: [
      { lead: 'cello', oct: -12, pad: 'strings', bass: 'hold' },
      { lead: 'choir', pad: 'strings', bass: 'hold', bell: true },
      { lead: 'whistle', oct: 12, pad: 'choir', arp: 'harp' },
    ],
  },
};

// 세력 → 지도 음악
export const FACTION_SONG = {
  gondor: 'realm', dale: 'realm', rohan: 'rohan', rivendell: 'elves', lorien: 'elves', mirkwood: 'elves',
  erebor: 'dwarf', mordor: 'shadow', isengard: 'shadow', harad: 'south', rhun: 'south',
};
