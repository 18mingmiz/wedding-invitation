# 이재동 · 황은실 모바일 청첩장

## 현재 포함
- 사용자가 승인한 세로형 레이아웃 기반 페이지
- 업로드된 사진 3장과 레이아웃 이미지에서 추출한 원앙 일러스트
- 지도 앱 링크, 계좌번호 복사, 카카오톡 공유 준비
- 방명록/참석 회신 UI
- 관리자 로그인 및 CSV 다운로드 페이지
- Supabase 테이블 및 보안 정책 SQL

## 배포 전 꼭 필요한 설정
정적 HTML만으로 방명록과 참석 회신을 저장할 수 없습니다. Supabase 프로젝트를 만든 뒤 `supabase-setup.sql`을 SQL Editor에서 실행하고 `config.js`를 채우세요.

`config.js`:
- `SUPABASE_URL`: Supabase Project URL
- `SUPABASE_ANON_KEY`: Supabase anon/publishable key
- `KAKAO_JS_KEY`: Kakao Developers JavaScript 키 (선택)
- `ADMIN_EMAIL`: 참고용 관리자 이메일 (로그인은 admin.html에서 입력)

관리자 계정은 Supabase Authentication에서 이메일/비밀번호 계정으로 생성하세요. 신랑·신부가 같은 계정으로 함께 로그인할 수 있습니다. 관리자 비밀번호를 HTML/JS 파일에 직접 넣지 마세요.

## 보안 주의
제공된 SQL은 공개 방명록 읽기/쓰기, 공개 RSVP 제출, 지정한 관리자 이메일만 RSVP를 읽도록 제한합니다. SQL의 `REPLACE_WITH_ADMIN_EMAIL`을 두 사람이 공유할 관리자 로그인 이메일로 바꿔 실행하세요. Supabase Authentication에서 해당 이메일 계정 하나만 생성하고 공개 회원가입을 비활성화하세요. 공개 방명록은 스팸 방지 제한이 추가로 필요할 수 있습니다.

## 지도
카카오맵과 네이버지도는 황룡원 검색 링크로 연결됩니다. 티맵은 현재 TMAP 웹 진입 주소로 연결되어 있으며, 정식 목적지 딥링크는 모바일 기기에서 실제 테스트 후 조정해야 합니다.

## 디자인 문구
업로드된 레이아웃 이미지의 작은 인사말/혼주 표기 글씨는 원본 해상도가 낮아 정확히 판독되지 않습니다. `index.html`의 해당 문구는 배포 전에 고해상도 원문 또는 텍스트를 받아 교체해야 합니다.
