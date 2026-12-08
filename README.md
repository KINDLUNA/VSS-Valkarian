# VSS Valkarian

Korvath급 주력 전함 VSS 발카리안을 소개하는 인터랙티브 홈페이지입니다.

- 첫 화면: 워프 인트로 영상(11초) → 히어로 이미지로 크로스페이드 → 제목·버튼 페이드 인
- 마우스/드래그에 반응하는 별자리 배경, 상면·하면 비교 슬라이더, 제원표
- 사이트 중앙의 3D 뷰어(three.js): 분해도, 파츠별 보기, 와이어 모델
- 핵심 구역 9개(누르면 3D에서 해당 부위 분리), 디테일 갤러리, 규모 비교

## 구조

| 경로 | 내용 |
|---|---|
| `index.html` | 배포용 페이지 (빌드 결과, 직접 수정하지 않음) |
| `img/` | 확정 디자인 이미지, 디테일 크롭, 워프 영상(mp4/webm) |
| `src/site.html` | 사이트 원본. `<!--VIEWER-->` 자리에 3D 뷰어 코드가 들어감 |
| `src/viewer-src.html` | 원본 3D 뷰어 |
| `src/build.py` | `site.html` + 뷰어 → `index.html` |
| `src/warp.py`, `src/render-warp.js` | 워프 영상 렌더링 |

## 빌드

```bash
python3 src/build.py
```

## 로컬 미리보기

```bash
python3 -m http.server 8000
```

## 워프 영상 다시 만들기

```bash
python3 src/warp.py
```

```bash
(cd src && python3 -m http.server 8765)
```

```bash
node src/render-warp.js full
```

```bash
ffmpeg -framerate 30 -i frames/f%04d.png -vf "fade=in:0:15" -c:v libx264 -pix_fmt yuv420p -crf 27 -preset slow -movflags +faststart -an img/warp.mp4
```

```bash
ffmpeg -framerate 30 -i frames/f%04d.png -vf "fade=in:0:15" -c:v libvpx-vp9 -b:v 6M -maxrate 8M -row-mt 1 -an img/warp.webm
```

`render-warp.js`는 Playwright가 필요합니다. CDN에 접속할 수 없으면 `THREE_DIR`에 three@0.160.0 npm 패키지를 푼 경로를 지정하세요.
