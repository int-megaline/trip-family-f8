# 아버지 팔순 기념 전라도 가족여행 · PWA

2026.12.04(금) ~ 12.06(일) · 원주 출발/도착 · 군산 · 여수(숙소) · 구례 · 순천 · 전주

| 파일 | 역할 |
|---|---|
| `index.html` | 페이지 골격 (7개 탭, PWA 메타태그) |
| `styles.css` | 기본 디자인 (APSSE 여정표와 동일 디자인 시스템) |
| `family.css` | 가족여행 전용 추가 스타일 (동선도, 차트, 맛집, 팔순) |
| `data.js` | 여정 데이터 — **일정 변경 시 이 파일만 수정** |
| `app.js` | 렌더링, D-Day, 진행 일정 강조, 체크리스트, PWA 설치 |
| `manifest.json` / `sw.js` | PWA 앱 정보 / 오프라인 캐시 |
| `icons/` | 파비콘 · 앱 아이콘 (한옥 지붕 · 80 · 남해 바다) |

## 게시 (GitHub Pages)
1. 새 저장소(예: `family-trip-80`)에 이 폴더 전체 업로드
2. Settings → Pages → Branch `main` / root 저장
3. `https://int-megaline.github.io/trip-family-f8/` 접속 → 상단 `앱 설치` (iPhone은 공유 → 홈 화면에 추가)

## 수정 시
- `data.js` 수정 후 `sw.js`의 `VERSION` 값을 올리고 `index.html`의 `?v=` 값도 함께 변경
