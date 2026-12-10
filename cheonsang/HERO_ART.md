# 천상 — 주인공 전직 그림 24장 (성별 × 직업 × 단계)

주인공은 전직할 때 모습이 바뀝니다. 나라와는 무관하고, **성별 2 × 직업 3 × 단계 4(일반·정예·영웅·전설) = 24장**을 모두 새로 그립니다.
일반 단계 6장(`hero_m_sword` 등)도 **다시 그려서 기존 파일을 바꿉니다.** 없는 단계는 바로 아래 단계 그림을 그대로 쓰므로, 한 세트씩 올려도 됩니다.

## 사용 방법

1. **일반 단계부터** 그립니다. 새로 그린 일반 그림이 그 세트의 기준 인물입니다.
2. 정예·영웅·전설은 **방금 그린 일반 그림을 참조 이미지로 함께 올려** 같은 인물·같은 얼굴로 그립니다. (일반 단계는 참조 없이, 또는 화풍 기준 그림 한두 장만 참조해 그려도 됩니다.)
3. 아래 "공통 스타일 문구"와 표의 프롬프트를 이어 붙여 한 장씩 그립니다.
4. 파일 이름은 표의 "파일 이름" 그대로 합니다(`.png` 가능, 512×768 비율 2:3이면 변환은 제가 합니다).
5. 한 세트(예: 남 검객 4장)를 올려 주시면 바로 넣습니다.

## 공통 스타일 문구 (모든 장에 붙이기)

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

정예·영웅·전설에는 맨 앞에 `same character as the reference image, same face, same art style,`를 덧붙입니다. 일반 단계는 붙이지 않습니다.

## 단계 느낌 (모든 직업 공통)

| 단계 | 파일 뒤 | 이름(검객/궁사/도사) | 느낌 |
|---|---|---|---|
| 일반 | (없음) | 검객 / 궁사 / 도사 | 장사를 시작한 젊은 상인. 여행 차림에 소박한 장비 |
| 정예 | `_elite` | 검사 / 명궁 / 도인 | 일반보다 한 단계 정돈된 모습. 새 장비 한두 가지, 눈빛에 자신감 |
| 영웅 | `_hero` | 검호 / 궁호 / 진인 | 이름이 알려진 모습. 장식·망토·문양이 화려해지고 기운이 보임 |
| 전설 | `_legend` | 검신 / 궁신 / 선인 | 신화 같은 모습. 크게 휘날리는 옷자락, 빛·기운, 가장 화려한 차림 |

## 여성 주인공 연출

여성 3세트(`hero_f_*`)는 몸의 곡선과 풍성한 볼륨이 드러나는 풍만한 체형으로 그립니다. 옷과 갑옷은 그 체형에 맞게 재단하고, 품위 있고 당당한 분위기를 유지합니다. 단계가 오를수록 차림은 더 화려해집니다.

---

## 1. 남자 검객 계열 

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_m_sword` | 일반 · 검객 | young East Asian male swordsman merchant, travel cloak, sword at the side, textured woodblock print style, half body portrait |
| `hero_m_sword_elite` | 정예 · 검사 | young East Asian male swordsman merchant, now a trained swordsman, polished leather armor over his travel clothes, sword at the side, steady confident gaze |
| `hero_m_sword_hero` | 영웅 · 검호 | East Asian male master swordsman, renowned blade, layered armor with brass fittings, crimson sash and short cape, sword half drawn, strong presence |
| `hero_m_sword_legend` | 전설 · 검신 | East Asian male sword saint, legendary swordsman whose blade no one can stop, ornate armor with dragon motifs, long flowing crimson cape in the wind, glowing blade, mythic aura |

## 2. 남자 궁사 계열 

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_m_bow` | 일반 · 궁사 | young East Asian male archer merchant, travel clothes, bow and quiver on his back, textured woodblock print style, half body portrait |
| `hero_m_bow_elite` | 정예 · 명궁 | young East Asian male archer merchant, now a skilled archer, leather bracers and quiver, composite bow in hand, sharp focused eyes |
| `hero_m_bow_hero` | 영웅 · 궁호 | East Asian male master archer, renowned marksman, feathered cap, layered coat with brass fittings, large quiver of arrows, drawing the bow |
| `hero_m_bow_legend` | 전설 · 궁신 | East Asian male archery god, legendary archer said to hit the stars, ornate robes and armor, long ribbons flowing in the wind, glowing arrow on the string, mythic aura |

## 3. 남자 도사 계열 

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_m_taoist` | 일반 · 도사 | young East Asian male Taoist mage merchant, talismans, wide sleeves, textured woodblock print style, half body portrait |
| `hero_m_taoist_elite` | 정예 · 도인 | young East Asian male Taoist merchant, now an adept, talismans and prayer beads, wide sleeves, calm expression |
| `hero_m_taoist_hero` | 영웅 · 진인 | East Asian male true Taoist master, embroidered robes with trigram patterns, floating talismans around him, thunder light in his hand |
| `hero_m_taoist_legend` | 전설 · 선인 | East Asian male immortal sage, legendary Taoist who commands thunder with a single talisman, flowing white and indigo robes, lightning and clouds, mythic aura |

## 4. 여자 검객 계열 (여성 연출 적용)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_f_sword` | 일반 · 검객 | young East Asian female swordswoman merchant, curvy full-figured build, tailored travel cloak, sword at the side, textured woodblock print style, half body portrait |
| `hero_f_sword_elite` | 정예 · 검사 | young East Asian female swordswoman merchant, curvy full-figured build, now a trained swordswoman, tailored leather armor over travel clothes, sword at the side, confident gaze |
| `hero_f_sword_hero` | 영웅 · 검호 | East Asian female master swordswoman, curvy full-figured build, tailored layered armor with brass fittings, crimson sash and short cape, sword half drawn, proud presence |
| `hero_f_sword_legend` | 전설 · 검신 | East Asian female sword saint, curvy full-figured build, legendary swordswoman, ornate tailored armor with dragon motifs, long flowing crimson cape in the wind, glowing blade, mythic aura |

## 5. 여자 궁사 계열 (여성 연출 적용)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_f_bow` | 일반 · 궁사 | young East Asian female archer merchant, curvy full-figured build, tailored travel clothes, bow and quiver on her back, textured woodblock print style, half body portrait |
| `hero_f_bow_elite` | 정예 · 명궁 | young East Asian female archer merchant, curvy full-figured build, now a skilled archer, leather bracers and quiver, composite bow in hand, sharp focused eyes |
| `hero_f_bow_hero` | 영웅 · 궁호 | East Asian female master archer, curvy full-figured build, tailored layered coat with brass fittings, large quiver, drawing the bow, proud presence |
| `hero_f_bow_legend` | 전설 · 궁신 | East Asian female archery goddess, curvy full-figured build, legendary archer said to hit the stars, ornate tailored robes, long ribbons flowing in the wind, glowing arrow on the string, mythic aura |

## 6. 여자 도사 계열 (여성 연출 적용)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_f_taoist` | 일반 · 도사 | young East Asian female Taoist mage merchant, curvy full-figured build, talismans, wide sleeves, textured woodblock print style, half body portrait |
| `hero_f_taoist_elite` | 정예 · 도인 | young East Asian female Taoist merchant, curvy full-figured build, now an adept, talismans and prayer beads, wide sleeves, calm expression |
| `hero_f_taoist_hero` | 영웅 · 진인 | East Asian female true Taoist master, curvy full-figured build, embroidered tailored robes with trigram patterns, floating talismans, thunder light in her hand |
| `hero_f_taoist_legend` | 전설 · 선인 | East Asian female immortal sage, curvy full-figured build, legendary Taoist who commands thunder with a single talisman, flowing white and indigo robes, lightning and clouds, mythic aura |

---

## 체크리스트

- [ ] hero_m_sword  - [ ] hero_m_sword_elite  - [ ] hero_m_sword_hero  - [ ] hero_m_sword_legend
- [ ] hero_m_bow  - [ ] hero_m_bow_elite    - [ ] hero_m_bow_hero    - [ ] hero_m_bow_legend
- [ ] hero_m_taoist  - [ ] hero_m_taoist_elite - [ ] hero_m_taoist_hero - [ ] hero_m_taoist_legend
- [ ] hero_f_sword  - [ ] hero_f_sword_elite  - [ ] hero_f_sword_hero  - [ ] hero_f_sword_legend
- [ ] hero_f_bow  - [ ] hero_f_bow_elite    - [ ] hero_f_bow_hero    - [ ] hero_f_bow_legend
- [ ] hero_f_taoist  - [ ] hero_f_taoist_elite - [ ] hero_f_taoist_hero - [ ] hero_f_taoist_legend
