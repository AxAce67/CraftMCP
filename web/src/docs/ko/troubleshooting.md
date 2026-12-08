# 문제 해결

## 서버가 연결되지 않음 {#connect}

`/craftmcp status`를 실행하세요. 연결되지 않았다면 최근 오류도 표시됩니다.

- **토큰이 없음**: `/craftmcp pair`를 실행하고 브라우저에서 끝까지 진행합니다.
- **토큰이 거부됨**: 대시보드에서 서버를 삭제했거나 토큰이 바뀌었습니다. 다시 연결하세요.
- **릴레이에 닿지 않음**: 서버가 `craftmcp.aki.sh`의 443 포트로 바깥 방향 연결을 할 수 있어야 합니다. 호스트의 방화벽을 확인하세요. 대부분의 호스팅은 기본으로 허용합니다.

`config.yml`을 바꾼 뒤에는 `/craftmcp reload`를 실행합니다.

## 페어링이 안 됨 {#pair}

- 코드는 10분 동안 유효합니다. `/craftmcp pair`를 다시 실행하면 새 코드가 나옵니다.
- 한 서버에서 동시에 진행할 수 있는 페어링은 하나입니다. 앞의 것이 끝나거나 만료될 때까지 기다리세요.
- 설정에 `relay.url`이 있어야 합니다. 기본값은 호스팅 릴레이입니다.

## AI가 서버를 보지 못함 {#not-seen}

- [대시보드](/docs/dashboard)에서 서버가 온라인인지 확인합니다.
- AI 앱이 일부 [프로젝트](/docs/dashboard#projects)로 제한되어 있을 수 있습니다. **AI 앱**에서 확인하세요.
- 일부 클라이언트는 시작할 때만 도구 목록을 불러옵니다. 클라이언트를 재시작하거나 새 대화를 시작하세요.

## AI가 허용되지 않았다고 함 {#not-allowed}

서버의 모드에서 허용되지 않습니다. 대시보드의 서버 페이지에서 다른 모드를 고르세요. `max-mode`보다 높은 모드는 `plugins/CraftMCP/config.yml`의 `max-mode`를 올리고 `/craftmcp reload`를 실행하면 고를 수 있습니다. [권한과 승인](/docs/levels#modes)을 보세요.

파일이 허용된 경로 밖이라고 하면 `files.allowed`에 추가합니다([설정](/docs/config#files) 참고). jar, 월드, CraftMCP 자체 폴더는 절대 열 수 없습니다.

## 승인이 보이지 않음 {#approvals}

- `craftmcp.approve`가 있는 플레이어에게만 보입니다. OP는 기본으로 가지고 있으며, Velocity에서는 권한 플러그인으로 줍니다.
- 권한이 있는 사람이 온라인에 없으면 콘솔이나 대시보드에서 답하거나 [알림](/docs/notifications)을 설정하세요.
- 승인은 `approval.timeout-seconds`(90초) 뒤에 만료되고 작업은 실행되지 않습니다.

## 변경 때문에 문제가 생김 {#undo}

파일을 바꾸기 전에는 항상 백업합니다. AI에게 "server.properties의 마지막 변경을 되돌려 줘"라고 하거나 `plugins/CraftMCP/backups/`를 보세요. `install_plugin`으로 교체된 플러그인은 `plugins/CraftMCP/old-jars/`에 있습니다.

## 그래도 해결되지 않음 {#help}

`/craftmcp status` 출력과 서버 로그의 관련 줄을 붙여 [GitHub에 문제를 신고](https://github.com/AxAce67/CraftMCP/issues)하세요. `relay.token`은 넣지 마세요.
