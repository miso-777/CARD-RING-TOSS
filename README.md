# 카드링 던지기

- `3d/` : three.js + cannon-es 3D 버전 (최신)
- `2d-prototype/` : 처음 만든 2D 새총 방식 프로토타입 (단일 HTML)

## 실행 (3d)
ES 모듈을 쓰므로 파일을 더블클릭하지 말고 로컬 서버로 여세요.

    cd 3d
    python3 -m http.server 8000
    # 브라우저에서 http://localhost:8000

three.js 0.160.0 과 cannon-es 0.20.0 은 index.html 의 importmap 에서 jsDelivr CDN 으로 불러오므로 인터넷 연결이 필요합니다.

## 조정 지점 (3d/js/game.js)
- SWIPE_MIN / SWIPE_MAX : 밀기 속도(화면 높이/초) -> 세기 환산 범위
- launchVelocity 의 140 + power*160 : 실제 날아가는 속도(cm/s)
- EL : 던지는 각도(라디안)
- RING_R : 링 반지름(cm)
- yaw 의 *.6 : 비스듬히 밀 때 방향 민감도

## 파일 구성 (3d/js)
- game.js : 렌더러, 물리, 입력, 점수 판정, 게임 흐름
- layout.js : 연필꽂이 속 필기구의 무작위 배치와 점수 계산
- instruments.js : 필기구 7종 모델
- office.js : 책상, 모니터, 키보드 등 배경 소품
- textures.js : 절차적 텍스처(나뭇결, 철망 구멍, 키보드 등)
