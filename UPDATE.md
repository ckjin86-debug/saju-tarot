# 업데이트 방법

정적 사이트라 서버 재배포가 필요 없습니다. 파일을 고치고 push 하면 GitHub Pages가 자동 반영합니다.

1. `engine/*.js`, `app.js`, `style.css` 수정
2. `index.html`의 `?v=YYYYMMDD` 쿼리 값을 모두 새 값으로 바꿔 캐시를 갱신
3. `git add -A && git commit && git push`

데이터(`engine/data.js`)는 비공개 레포 `saju-tarot-lab`의 `build_export.py`로 파이썬 원본에서 재생성합니다.
