# 천상 배경음 — 수노(Suno)용 프롬프트

곡마다 **스타일 칸**과 **빼고 싶은 스타일 칸**을 그대로 복사해 붙이면 됩니다. 모두 노래 없는 연주곡입니다.

## 만드는 법

1. 수노에서 **Custom** 모드를 켜고 **Instrumental**(연주곡)을 켭니다.
2. 아래 곡의 `Style` 상자를 **Style of Music** 칸에 붙입니다.
3. `Exclude` 상자는 **Exclude styles** 칸에 붙입니다. 칸이 없으면 건너뜁니다.
4. `Lyrics` 상자는 곡의 짜임을 알려 주는 표시입니다. Instrumental을 켜서 가사 칸이 사라지면 건너뜁니다. 가사 칸이 있다면 붙입니다(노래는 나오지 않습니다).
5. **Title** 칸에는 파일 이름(예: `city_joseon`)을 넣어 두면 나중에 찾기 쉽습니다.
6. 두 곡이 나오면 더 마음에 드는 쪽을 **MP3로 내려받습니다**.

## 고르는 기준

- 길이는 1분 30초~3분이면 충분합니다. 게임이 끝없이 되풀이해 틉니다.
- **끝에서 소리가 작아지며 사라지는(페이드 아웃) 곡은 피하세요.** 되풀이할 때 끊겨 들립니다. 처음과 끝의 세기가 비슷한 곡이 좋습니다.
- 갑자기 노래가 나오면 버리고 다시 만듭니다.
- 다른 곡끼리 소리 크기가 많이 다르면 제가 맞춥니다.

## 넣는 법

- **가장 쉬운 방법:** 받은 MP3를 대화창에 올려 주세요. 제가 이름을 바꾸고, 소리 크기를 맞추고, 앞뒤 빈 곳을 잘라서 넣겠습니다.
- 직접 넣을 때: `python3 tools/bgm_loop.py <받은 곡.mp3> assets/bgm/<파일 이름>.mp3`로 다듬어 넣은 뒤 `python3 tools/add_art.py --scan`을 실행합니다. 끝 4초를 처음 4초와 겹쳐 이음매 없이 되풀이되게 하고 소리 크기를 맞춥니다.
- 모든 곡을 다 만들 필요는 없습니다. 없는 곡은 비슷한 곡이 대신 나옵니다. 그마저 없으면 지금처럼 게임이 직접 만든 국악풍 가락이 나옵니다.
- **우선순위:** ★ 표시 6곡만 있어도 거의 모든 장면이 채워집니다.

✓ = 들어간 곡

| 파일 이름 | 어디서 | 없으면 대신 |
|---|---|---|
| ★ `title` ✓ | 첫 화면 | city_joseon |
| ★ `city_joseon` ✓ | 조선 도시 (한양·부산포·평양·의주) | 합성 가락 |
| `city_ming` ✓ | 명 도시 (북경·남경·항주·광주) | 합성 가락 |
| `city_japan` ✓ | 일본 도시 (나가사키·오사카·교토·에도) | 합성 가락 |
| `city_north` ✓ | 여진 도시 (건주) | 합성 가락 |
| `city_south` ✓ | 남방 도시 (나하·마닐라·마카오·호이안·아유타야·반텐) | 합성 가락 |
| ★ `travel_land` ✓ | 육로 이동 | 합성 가락 |
| `travel_sea` ✓ | 뱃길 이동 | travel_land |
| ★ `battle` ✓ | 보통 전투 (사냥·도적) | 합성 가락 |
| ★ `battle_boss` ✓ | 보스·두령·주간 강적 | battle |
| `battle_war` ✓ | 전쟁 임무·공성전·대회전 | battle_boss |
| `battle_legend` ✓ | 전설 시험 전투 | battle_boss |
| `tower` ✓ | 시련의 탑 | battle_boss |
| `mythic` ✓ | 신화 보스 | battle_boss |
| ★ `ending` ✓ | 천상(天商) 엔딩 | title |

---

## ★ title — 첫 화면

**Style of Music**

```
epic cinematic East Asian orchestral, Korean traditional instruments, daegeum bamboo flute solo opening, gayageum plucks, deep janggu and buk drums, soaring strings, majestic and nostalgic, 16th century merchant adventure, slow build to grand theme, 80 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, choir lyrics, rap, electronic beat, EDM, modern pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: lone daegeum over misty strings]
[Theme: gayageum melody with janggu]
[Build: full orchestra and war drums]
[Grand Theme]
[Bridge: soft flute]
[Grand Theme]
[Outro: sustained strings, no fade]
```

## ★ city_joseon — 조선 도시

**Style of Music**

```
calm Korean traditional music, gayageum and geomungo, gentle daegeum flute, soft janggu in slow jinyangjo rhythm, pentatonic, bustling Joseon market town ambience, warm and peaceful, loopable, 72 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electronic, synth pad, heavy drums, epic orchestra
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: gayageum]
[Verse: gayageum melody with janggu]
[Verse: daegeum answers]
[Bridge: geomungo low pattern]
[Verse: gayageum and daegeum together]
[Outro: returns to the intro phrase, steady volume]
```

## city_ming — 명 도시

**Style of Music**

```
traditional Chinese instrumental, guzheng and erhu lead, dizi flute, pipa tremolo, light woodblock and small gong, elegant Ming dynasty city, prosperous silk market, pentatonic, graceful and lively, loopable, 84 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electronic, modern drums, pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: guzheng glissando]
[Verse: erhu melody]
[Verse: dizi and pipa]
[Bridge: soft gong and woodblock]
[Verse: erhu and guzheng together]
[Outro: back to the intro phrase, steady volume]
```

## city_japan — 일본 도시

**Style of Music**

```
traditional Japanese instrumental, shamisen and koto, shakuhachi flute, light taiko and kotsuzumi hand drum, Sengoku era castle town, Kyoto streets, in scale, calm yet tense, loopable, 76 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electronic, modern drums, anime pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: koto]
[Verse: shamisen melody]
[Verse: shakuhachi answers]
[Bridge: kotsuzumi and soft taiko]
[Verse: shamisen and koto together]
[Outro: back to the intro phrase, steady volume]
```

## city_north — 여진 도시

**Style of Music**

```
northern steppe folk instrumental, Manchu and Mongolian flavor, horsehead fiddle morin khuur, low throat drone without words, frame drum, cold wind ambience, pine forest frontier town, rugged and proud, loopable, 80 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, lyrics, electronic, pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: wind and drone]
[Verse: fiddle melody over frame drum]
[Verse: fiddle with plucked lute]
[Bridge: drum alone]
[Verse: full ensemble]
[Outro: drone, steady volume]
```

## city_south — 남방 도시

**Style of Music**

```
Southeast Asian and Ryukyu inspired instrumental, sanshin plucks, gamelan bronze bells, kulintang gongs, bamboo xylophone, light hand drums, tropical harbor trading port, warm sea breeze, bright and relaxed, loopable, 90 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electronic, reggaeton, pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: gamelan bells]
[Verse: sanshin melody]
[Verse: bamboo xylophone answers]
[Bridge: gongs and hand drums]
[Verse: full ensemble]
[Outro: back to the intro phrase, steady volume]
```

## ★ travel_land — 육로 이동

**Style of Music**

```
Korean traditional travel music, semachi rhythm in 9/8 feel, janggu and buk steady march, piri and haegeum melody, gayageum accompaniment, walking with an ox cart over mountain roads, cheerful and adventurous, loopable, 96 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electronic, rock drums
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: janggu semachi rhythm]
[Verse: haegeum melody]
[Verse: piri takes the lead]
[Bridge: gayageum solo over drums]
[Verse: haegeum and piri together]
[Outro: rhythm continues, steady volume]
```

## travel_sea — 뱃길 이동

**Style of Music**

```
East Asian sea voyage instrumental, slow rolling 6/8 rhythm, daegeum and dizi flutes, gayageum arpeggios, deep drum like oars, gentle strings like waves, wide open ocean, hopeful and wistful, loopable, 70 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, sea shanty lyrics, electronic
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: waves of strings]
[Verse: flute melody over rolling 6/8]
[Verse: gayageum arpeggios]
[Bridge: oar drum beat]
[Verse: full ensemble]
[Outro: strings, steady volume]
```

## ★ battle — 보통 전투

**Style of Music**

```
fast East Asian battle music, Korean buk war drums and janggu, piri and taepyeongso shrill reed, aggressive gayageum strums, taiko hits, driving rhythm, sword fight against bandits and beasts, intense, loopable, 150 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electric guitar, dubstep, EDM
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: war drums]
[Verse: taepyeongso melody]
[Verse: gayageum strums and drums]
[Bridge: drums break]
[Verse: full ensemble]
[Outro: drum hits, steady volume]
```

## ★ battle_boss — 보스 전투

**Style of Music**

```
dark epic East Asian boss battle, massive taiko and buk drums, ominous low brass, dissonant haegeum and erhu, shrill taepyeongso, gong crashes, wordless male chant, yokai demon king, fearsome and heroic, loopable, 140 bpm, instrumental
```

**Exclude styles**

```
vocals with lyrics, rap, electric guitar, EDM, pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: gong and low drums]
[Verse: ominous strings and brass]
[Verse: taepyeongso heroic theme]
[Bridge: wordless chant over drums]
[Verse: full orchestra climax]
[Outro: drum hits, steady volume]
```

## battle_war — 전쟁

**Style of Music**

```
large scale East Asian war epic, armies clashing, huge taiko ensemble, Korean nabal horn calls, marching snare, full orchestra with traditional reeds, cannon like percussion hits, siege of a castle, heroic and tragic, loopable, 130 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electric guitar, EDM
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: horn calls]
[Verse: marching drums and strings]
[Verse: reed melody heroic theme]
[Bridge: cannon percussion hits]
[Verse: full orchestra climax]
[Outro: horn call, steady volume]
```

## battle_legend — 전설 시험

**Style of Music**

```
solemn heroic East Asian duel music, a hero facing a legend, slow powerful buk drums building to fast, daegeum solo, guzheng tremolo, strings swelling, honorable and moving, loopable, 120 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electric guitar, EDM
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: daegeum solo]
[Verse: drums build]
[Verse: strings and guzheng heroic theme]
[Bridge: drums alone]
[Verse: full climax]
[Outro: daegeum over drums, steady volume]
```

## tower — 시련의 탑

**Style of Music**

```
mysterious ascending East Asian dungeon music, ritual bells and temple gongs, low drone, steady frame drum, eerie geomungo, shakuhachi breath, climbing an endless stone tower, tense and hypnotic, loopable, 110 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electronic beat, pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: temple bell]
[Verse: drone and drum]
[Verse: geomungo pattern]
[Bridge: shakuhachi breath]
[Verse: everything together, rising]
[Outro: bell, steady volume]
```

## mythic — 신화 보스

**Style of Music**

```
colossal mythic East Asian battle, divine dragon and giant bird, thunderous taiko and buk, epic choir of wordless voices, full orchestra, shrill taepyeongso and erhu, storm and lightning feeling, awe inspiring, loopable, 145 bpm, instrumental
```

**Exclude styles**

```
vocals with lyrics, rap, electric guitar, EDM
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: thunder drums]
[Verse: choir and brass]
[Verse: taepyeongso and erhu theme]
[Bridge: storm percussion]
[Verse: full climax]
[Outro: drum hits, steady volume]
```

## ★ ending — 엔딩

**Style of Music**

```
triumphant and emotional East Asian orchestral finale, gayageum and daegeum main theme, warm strings, gentle janggu, celebratory gongs, a merchant who rose to rule the trade of the world, grand and nostalgic, 78 bpm, instrumental
```

**Exclude styles**

```
vocals, singing, electronic, pop
```

**Lyrics** (가사 칸이 있을 때만)

```
[Instrumental]
[Intro: daegeum solo]
[Theme: gayageum and strings]
[Build: full orchestra]
[Grand Theme: celebratory gongs]
[Outro: daegeum over strings, steady volume]
```
