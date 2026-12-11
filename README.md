# book-tracker

## vendor/ — Firebase 10.7.1 (2026-12-11 부터 앱과 같이 배포)

`https://www.gstatic.com/firebasejs/10.7.1/` 에서 받은 그대로다. 판을 올릴 때는 세 파일을 다시 받고 아래 값과 `sw.js` 의 `OWN` 을 고친다.

| 파일 | 크기 | sha384 (base64) |
|---|---|---|
| firebase-app-compat.js | 29,173 | yuGdyIzzYtOBlBG6JOWn+Ey9kpq7HocusNuxEGyyohr1eEyXpeEyehIIXC/hznw4 |
| firebase-auth-compat.js | 136,317 | lI+CxEx/bCvWP1b0OK13j5HTrTZP7yf1xle8TVOFq2smz6KC1RChTarRV/RHP5PP |
| firebase-database-compat.js | 165,790 | M6AmjBRXEjkdGzRN1Y94xtkmblFbYBSLkqzyZ8rPvpRM2c48nhjIRFXVvUM/VATL |

## 판 번호

`index.html` 의 `APP_VER`(설정 탭 「앱 정보」에 보인다)과 `sw.js` 의 `CACHE` 를 같이 올린다.
