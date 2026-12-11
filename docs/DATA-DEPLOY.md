# nutrifit-data 배포 절차 (feat/pillyze)

운영 D1 `nutrifit`(Payload CMS)은 그대로 두고, 공공데이터·회원 데이터는 새 D1 `nutrifit-data`(binding `DATA`)에 둔다.
아래 단계는 사용자 승인 후에만 실행한다. 순서를 바꾸지 않는다.

## 0. 사전 확인
- `pnpm test`, `pnpm exec tsc --noEmit -p .`, `node scripts/check-links.mjs`(온라인 검사: links.json 전 링크 lptag=AF8819972·상품ID 일치)
- 원천 데이터 최신화 후 `node scripts/data/build-data.mjs` → `src/data/gen/*.json`, `.data-build/*.sql`

## 1. D1 생성 (1회)
```
pnpm exec wrangler d1 create nutrifit-data
```
출력된 `database_id`로 `wrangler.jsonc`의 `DATA` 항목 임시값 `00000000-0000-4000-8000-00000000da7a`를 교체한다.

## 2. 스키마 (additive만: CREATE IF NOT EXISTS)
```
pnpm exec wrangler d1 migrations apply nutrifit-data --remote
```
`migrations-data/0001_init.sql`(foods, food_top, food_groups, products, hf_ingredients, risk_items, recipes, deeplinks, members, member_items, questions), `0002_rankings.sql`, `0003_partnership.sql`.

## 3. 데이터 적재 (INSERT … ON CONFLICT DO UPDATE만, DELETE/REPLACE 없음)
```
pnpm exec wrangler d1 execute nutrifit-data --remote --file .data-build/<파일>.sql   # 파일별로 순서대로
```
로컬 검증 건수: foods 22,650 / food_top 1,111 / food_groups 45 / products 46,799 / hf_ingredients 714 / risk_items 1,373 / recipes 5 / rankings 2,421 / deeplinks 0.
적재 후 `SELECT count(*)`로 위 건수와 대조한다.

## 4. CMS 마이그레이션 (Posts.columnType, additive)
`src/migrations/20261211_120000_post_column_type.ts`는 `pnpm run deploy:database`(payload migrate)로 적용된다.

## 5. 시크릿 (값은 출력·커밋하지 않는다)
```
pnpm exec wrangler secret put SESSION_SECRET        # 회원 세션 서명, 32바이트 이상 랜덤
pnpm exec wrangler secret put KAKAO_REST_KEY        # 발급 후. 없으면 '준비 중'으로 동작
pnpm exec wrangler secret put KAKAO_CLIENT_SECRET   # 선택
pnpm exec wrangler secret put NAVER_CLIENT_ID
pnpm exec wrangler secret put NAVER_CLIENT_SECRET
```
카카오·네이버 콘솔의 Redirect URI: `https://nutrifit.kr/auth/kakao-callback`, `https://nutrifit.kr/auth/naver-callback`.

## 6. 배포
```
pnpm run deploy
```
배포 후 확인: `/foods`, `/products`, `/nutrients/vitamin-d`, `/ranking`, `/analysis`, `/partnership`, `/qna`, `/login`(카카오·네이버 키 없으면 '준비 중').
`custom-worker.ts`의 `CACHE_VERSION`을 올리면 엣지 캐시가 비워진다. `/auth`, `/my`, `/partnership/admin`, `/qna/ask`, `/partnership/submit`은 캐시하지 않는다.

## 7. 운영 메모
- `/partnership/admin`: Payload 관리자 로그인 사용자만 문의 목록을 본다.
- 쿠팡 딥링크: `C:\Window_DEV\data\nutrifit-sources\coupang-requests.json`(973건)을 일괄 발급해 `deeplinks` 테이블에 넣으면 제품 상세에 '쿠팡 최저가 보기' 버튼이 나타난다. 위해·회수 이력 제품은 버튼을 숨긴다.
- 레시피: 식품안전나라 인증키 발급(본인인증) 전까지 `/foods/recipes`는 '준비 중'(noindex).
- 대량 페이지는 `publish_at`(KST 날짜)으로 단계 공개한다. 미래 날짜 행은 목록·사이트맵에서 빠진다.
