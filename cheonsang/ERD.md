# 천상(天商) 데이터 구조 (ERD)

2026-12-14 · 「새 시대」 시험판(`next/`) 기준. 서버는 Firestore 하나, 게임 상태는 한 덩어리 JSON(세이브)이다.

## 1. Firestore 문서 관계

```mermaid
erDiagram
  USERS ||--|| SAVE : "json 문자열"
  WORLD ||--o{ MEMBERS : "guilds/world/members/{uid}"
  WORLD ||--o{ RAID : "guilds/world/raid/{era_id}"
  WORLD ||--o{ SEASON : "guilds/world/season/{sid}"
  SEASON ||--o{ FLOW : "season/{sid}/flow/{uid}"
  WORLD ||--o{ GIFTS : "guilds/world/gifts/{id}"
  USERS ||--|| MEMBERS : "같은 uid"
  MEMBERS ||--o{ FLOW : "uid"
  MEMBERS ||--o{ GIFTS : "보낸이/받는이"

  USERS {
    string uid PK
    string json "세이브 (시험판은 t_json)"
    int savedAt "시험판은 t_savedAt"
  }
  WORLD {
    string admin "관리자 uid"
    string adminName
    array banned
    object notice
    int createdAt
  }
  MEMBERS {
    string uid PK
    string name "상단 이름"
    string acct "계정 이름"
    object crest "문장"
    string nation
    string rank "관직"
    int worth "재산"
    int gold
    int top "최고 레벨"
    array party "tid, tier, lv, name"
    object base "본거지 city, lv, 꾸미기"
    int visited
    int ach
    string city
    int at "마지막 접속"
    object mk "공유 시세: 흐름·거래 소식"
    object inv "도시별 투자액"
    object invAt "도시별 첫 투자 시각"
  }
  RAID {
    string id PK "시대 번호가 붙은 문서 이름"
    string kind "x{주차}=원정, orders=구매 의뢰, coop 방"
  }
  SEASON {
    string sid PK
    int start
    int end
  }
  FLOW {
    string uid PK
    int score "하루 점수"
  }
  GIFTS {
    string id PK
    string from
    string to
    object item
  }
```

시험판에서는 Firebase 규칙을 바꾸지 않으므로 members 문서는 `{t: 프로필}`, users 문서는 `t_` 접두 필드에 따로 저장한다. 원정·의뢰 문서 이름에는 시대 번호(`eraId`)를 붙여 옛 문서와 섞이지 않게 한다.

## 2. RAID 컬렉션 안의 문서

### 원정 `x{주차}` (월요일 00:00 KST 기준 주)

| 필드 | 뜻 |
|---|---|
| fort | 요새(waegu·mazeok·heukseon·yogoe) |
| good | 이번 주 보급 상품 |
| n, basis | 목표 인원과 그 근거(지난주 참여자 또는 최근 3일 접속자) |
| stage | 0 보급 · 1 성문 · 2 성벽 · 3 본진 · 4 함락 |
| left, max | 단계별 남은 양과 전체 양 |
| by[4] | 단계별 `{uid: 기여}` |
| names | `{uid: 이름}` |
| tries | `{uid: {날짜: 횟수}}` 하루 5번 |
| claimed | `{uid: {단계: true}}` 보상 수령 |
| honor | 함락 뒤 본진 명예 피해 `{uid: 피해}` |
| fellAt | 함락 시각 (72시간 혜택) |

### 구매 의뢰 `orders`

| 필드 | 뜻 |
|---|---|
| made | 문서 생성 시각 |
| o.{uid} | 한 사람 한 건. 끝나면 null |
| ├ g, city | 상품과 받을 도시 |
| ├ need, got | 원하는 수량(최대 500)과 받은 수량 |
| ├ price | 개당 값(기준가 3배 이하), 대금은 올릴 때 미리 뺀다 |
| ├ by | `{판 사람 uid: 수량}` |
| ├ at | 올린 시각 (3일 기한) |
| └ closed | 취소 여부. 정산 때 남은 대금을 돌려준다 |

## 3. 세이브(JSON) 구조

```mermaid
erDiagram
  SAVE ||--|| PLAYER : player
  SAVE ||--o{ UNIT : units
  SAVE ||--o{ CITY : cities
  SAVE ||--o| BASE : base
  SAVE ||--o{ INVEST : invest
  SAVE ||--o| TOWER : tower
  SAVE ||--o| STORY : story
  UNIT ||--o{ GEAR : eq
  PLAYER ||--o{ CARGO : cargo
  BASE ||--o{ BUILDING : b
  BASE ||--o{ DECO : deco

  SAVE {
    int v
    int era "시대 번호"
    int day "게임 날짜"
    array party "출전 uid (관직에 따라 3~6)"
    int savedAt
  }
  PLAYER {
    string name
    string nation "joseon/ming/japan"
    string job
    int gold
    string city
    object cargo "상품: 수량"
    object merit "나라별 공적"
    object ach "업적"
    object visited
  }
  UNIT {
    int uid PK
    string tid "병종"
    int lv "최대 200"
    int tier "등급, 신화 포함"
    object eq "w 무기, a 갑옷, r 투구"
    object train "단련 점수"
  }
  CITY {
    string id PK
    object stock "상품별 재고"
  }
  BASE {
    string city
  }
  BUILDING {
    string k "train/inn/hall/store/dock"
    int lv "1~3"
  }
  DECO {
    string k "석등·정원 등"
    int lv "1~3"
  }
  INVEST {
    string city PK
    int amount "최대 300만"
    int at "investAt"
  }
  GEAR {
    string id
    int grade "1~6, 6=신화(귀속)"
    array opts
  }
  TOWER {
    int best "최고 층 (200)"
  }
  STORY {
    int ch "이야기 장"
  }
```

그 밖의 세이브 필드: `hunts`, `quests`, `events`, `wars`, `relations`, `rivals`, `shops`, `mythic`, `mythicWk`, `codex`, `bestiary`, `dungeon`, `explore`, `ledger`, `news`, `collection`, `seasonRun`, `online`.

## 4. 계산 규칙 연결

- 도시 시세 = 재고 기반 계수 × (1 + 동료 흐름 보정, ±20%) × 함락 혜택(priceK).
- 깃발 주인 = 그 도시 `inv` 1위 (같으면 `invAt`이 이른 사람). 깃발 주인만 특산품 10% 할인.
- 원정 개인 보상 = 내 레벨 × 500 × 단계 배율 × 기여 비율(0.3~1.5).
