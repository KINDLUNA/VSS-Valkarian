# VSS Valkarian

Korvath급 주력 전함 VSS 발카리안을 소개하는 three.js 인터랙티브 홈페이지입니다.

- 첫 화면: 워프 인트로 영상(11초) → 히어로 이미지로 크로스페이드 → 제목·버튼 페이드 인
- 페이지 전체 뒤에 떠 있는 실시간 3D 전함: 스크롤하면 시점이 이어지고 빈 곳을 끌면 회전
- 스크롤 분해도: 장갑 → 무장·함교·골조 → 선체 → 내부 기관
- 3D 뷰어: 단계별 분해, 단면 절개, 투시, 와이어, 파츠 399개 개별 보기
- 내부 투어: 함교, 선실, 반응로, 격납고, 기관실 등 12개 구역

## 구조

빌드 과정이 없습니다. 파일을 그대로 정적 서버에 올리면 됩니다.

| 경로 | 내용 |
|---|---|
| `index.html` | 마크업과 스타일 |
| `js/site.js` | 글·수치, 인트로, 내비게이션, 설계도, 갤러리, 별 배경 |
| `js/app.js` | 섹션별 카메라, 스크롤 분해, 3D 뷰어, 내부 투어 |
| `js/stage.js` | 조명, 우주 배경, 분해·투시·와이어·단면 상태 |
| `js/ship.js`, `js/interior.js` | 선체와 내부 모델 |
| `js/kit.js`, `js/materials.js` | 도형 도구, 재질 |
| `data/trace.json`, `img/skin-*.webp` | 상면·하면 레퍼런스에서 뽑은 패널 윤곽과 표면 텍스처 |
| `img/` | 확정 디자인 이미지, 디테일 크롭, 워프 영상 |
| `tools/` | 레퍼런스 변환, 워프 영상 렌더러, 조작 자동 검사 |

## 로컬 미리보기

```bash
python3 -m http.server 8766
```

## 조작 검사

위 서버를 켜 둔 채 실행합니다. Playwright가 필요합니다.

```bash
node tools/check.js /tmp
```

## 워프 영상 다시 만들기

프로세스를 여러 개로 나눌 때는 연속된 프레임 구간으로 나눕니다.

```bash
node tools/render-warp.js 0 330
```

```bash
ffmpeg -framerate 30 -i frames/f%04d.png -vf "fade=in:0:15" -c:v libx264 -pix_fmt yuv420p -crf 27 -movflags +faststart -an img/warp.mp4
```

```bash
ffmpeg -framerate 30 -i frames/f%04d.png -vf "fade=in:0:15" -c:v libvpx-vp9 -b:v 5M -maxrate 7M -row-mt 1 -an img/warp.webm
```

CDN에 접속할 수 없으면 `THREE_DIR`에 three@0.160.0 npm 패키지를 푼 경로를 지정하세요.
