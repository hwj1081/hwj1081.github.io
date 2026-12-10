# 천상 — 주인공 전직 그림 18장 (성별 × 직업 × 단계)

주인공은 전직할 때 모습이 바뀝니다. 나라와는 무관하고, **성별 2 × 직업 3 × 단계 3 = 18장**을 그리면 됩니다.
일반 단계 6장(`hero_m_sword` 등)은 이미 있으니 다시 그리지 않습니다. 없는 단계는 바로 아래 단계 그림을 그대로 씁니다. 정예 그림만 먼저 올려도 그 단계부터 바뀝니다.

## 사용 방법

1. 이미 있는 일반 그림(`assets/portraits/hero_<성별>_<직업>.webp`)을 **참조 이미지로 함께 올립니다.** 같은 인물·같은 얼굴이어야 합니다.
2. 아래 "공통 스타일 문구"와 표의 프롬프트를 이어 붙여 한 장씩 그립니다.
3. 파일 이름은 표의 "파일 이름" 그대로 합니다(`.png` 가능, 512×768 비율 2:3이면 변환은 제가 합니다).
4. 한 세트(예: 남 검객 3장)를 올려 주시면 바로 넣습니다.

## 공통 스타일 문구 (모든 장에 붙이기)

```
same character as the reference image, same face, same art style, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 단계 느낌 (모든 직업 공통)

| 단계 | 파일 뒤 | 이름(검객/궁사/도사) | 느낌 |
|---|---|---|---|
| 정예 | `_elite` | 검사 / 명궁 / 도인 | 일반보다 한 단계 정돈된 모습. 새 장비 한두 가지, 눈빛에 자신감 |
| 영웅 | `_hero` | 검호 / 궁호 / 진인 | 이름이 알려진 모습. 장식·망토·문양이 화려해지고 기운이 보임 |
| 전설 | `_legend` | 검신 / 궁신 / 선인 | 신화 같은 모습. 크게 휘날리는 옷자락, 빛·기운, 가장 화려한 차림 |

## 여성 주인공 연출

여성 3세트(`hero_f_*`)는 몸의 곡선과 풍성한 볼륨이 드러나는 풍만한 체형으로 그립니다. 옷과 갑옷은 그 체형에 맞게 재단하고, 품위 있고 당당한 분위기를 유지합니다. 단계가 오를수록 차림은 더 화려해집니다.

---

## 1. 남자 검객 계열 (참조: `hero_m_sword`)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_m_sword_elite` | 정예 · 검사 | young East Asian male swordsman merchant, now a trained swordsman, polished leather armor over his travel clothes, sword at the side, steady confident gaze |
| `hero_m_sword_hero` | 영웅 · 검호 | East Asian male master swordsman, renowned blade, layered armor with brass fittings, crimson sash and short cape, sword half drawn, strong presence |
| `hero_m_sword_legend` | 전설 · 검신 | East Asian male sword saint, legendary swordsman whose blade no one can stop, ornate armor with dragon motifs, long flowing crimson cape in the wind, glowing blade, mythic aura |

## 2. 남자 궁사 계열 (참조: `hero_m_bow`)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_m_bow_elite` | 정예 · 명궁 | young East Asian male archer merchant, now a skilled archer, leather bracers and quiver, composite bow in hand, sharp focused eyes |
| `hero_m_bow_hero` | 영웅 · 궁호 | East Asian male master archer, renowned marksman, feathered cap, layered coat with brass fittings, large quiver of arrows, drawing the bow |
| `hero_m_bow_legend` | 전설 · 궁신 | East Asian male archery god, legendary archer said to hit the stars, ornate robes and armor, long ribbons flowing in the wind, glowing arrow on the string, mythic aura |

## 3. 남자 도사 계열 (참조: `hero_m_taoist`)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_m_taoist_elite` | 정예 · 도인 | young East Asian male Taoist merchant, now an adept, talismans and prayer beads, wide sleeves, calm expression |
| `hero_m_taoist_hero` | 영웅 · 진인 | East Asian male true Taoist master, embroidered robes with trigram patterns, floating talismans around him, thunder light in his hand |
| `hero_m_taoist_legend` | 전설 · 선인 | East Asian male immortal sage, legendary Taoist who commands thunder with a single talisman, flowing white and indigo robes, lightning and clouds, mythic aura |

## 4. 여자 검객 계열 (참조: `hero_f_sword`, 여성 연출 적용)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_f_sword_elite` | 정예 · 검사 | young East Asian female swordswoman merchant, curvy full-figured build, now a trained swordswoman, tailored leather armor over travel clothes, sword at the side, confident gaze |
| `hero_f_sword_hero` | 영웅 · 검호 | East Asian female master swordswoman, curvy full-figured build, tailored layered armor with brass fittings, crimson sash and short cape, sword half drawn, proud presence |
| `hero_f_sword_legend` | 전설 · 검신 | East Asian female sword saint, curvy full-figured build, legendary swordswoman, ornate tailored armor with dragon motifs, long flowing crimson cape in the wind, glowing blade, mythic aura |

## 5. 여자 궁사 계열 (참조: `hero_f_bow`, 여성 연출 적용)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_f_bow_elite` | 정예 · 명궁 | young East Asian female archer merchant, curvy full-figured build, now a skilled archer, leather bracers and quiver, composite bow in hand, sharp focused eyes |
| `hero_f_bow_hero` | 영웅 · 궁호 | East Asian female master archer, curvy full-figured build, tailored layered coat with brass fittings, large quiver, drawing the bow, proud presence |
| `hero_f_bow_legend` | 전설 · 궁신 | East Asian female archery goddess, curvy full-figured build, legendary archer said to hit the stars, ornate tailored robes, long ribbons flowing in the wind, glowing arrow on the string, mythic aura |

## 6. 여자 도사 계열 (참조: `hero_f_taoist`, 여성 연출 적용)

| 파일 이름 | 단계 | 프롬프트 |
|---|---|---|
| `hero_f_taoist_elite` | 정예 · 도인 | young East Asian female Taoist merchant, curvy full-figured build, now an adept, talismans and prayer beads, wide sleeves, calm expression |
| `hero_f_taoist_hero` | 영웅 · 진인 | East Asian female true Taoist master, curvy full-figured build, embroidered tailored robes with trigram patterns, floating talismans, thunder light in her hand |
| `hero_f_taoist_legend` | 전설 · 선인 | East Asian female immortal sage, curvy full-figured build, legendary Taoist who commands thunder with a single talisman, flowing white and indigo robes, lightning and clouds, mythic aura |

---

## 체크리스트

- [ ] hero_m_sword_elite  - [ ] hero_m_sword_hero  - [ ] hero_m_sword_legend
- [ ] hero_m_bow_elite    - [ ] hero_m_bow_hero    - [ ] hero_m_bow_legend
- [ ] hero_m_taoist_elite - [ ] hero_m_taoist_hero - [ ] hero_m_taoist_legend
- [ ] hero_f_sword_elite  - [ ] hero_f_sword_hero  - [ ] hero_f_sword_legend
- [ ] hero_f_bow_elite    - [ ] hero_f_bow_hero    - [ ] hero_f_bow_legend
- [ ] hero_f_taoist_elite - [ ] hero_f_taoist_hero - [ ] hero_f_taoist_legend
