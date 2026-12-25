# 함께하는 농장
- 주소: https://leeuiryeol.github.io/minigame-plaza/farm/ (방은 하나, 초대 코드 없음)
- 소스는 `src/`, `python3 farm/src/build.py` 로 `index.html` 하나로 합쳐요.
- 수치(작물·가격·피로·땅심)는 전부 `src/rules.js` 위쪽에 있어요. 고친 뒤 `node farm/test/balance.js 인원 하루분` 으로 풀세트까지 며칠 걸리는지 확인해요.
- 시험용 주소: `?net=local&pid=aaaa` 는 같은 브라우저 탭끼리만 연결, `&lag=1` 은 지연 흉내, `?mqtt=ws://…` 는 다른 중계 사용.
