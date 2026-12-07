# Velocity 네트워크

네트워크에서는 프록시와 각 백엔드 서버를 따로 연결합니다. AI에게는 서로 다른 서버로 보입니다.

## 설치 {#install}

1. 프록시의 `plugins/`에 `CraftMCP-Velocity-<버전>.jar`를 넣고 프록시를 재시작합니다.
2. AI가 사용할 각 백엔드 서버(Paper, Purpur, Folia)에 `CraftMCP-Paper-<버전>.jar`를 넣습니다.
3. 프록시와 각 백엔드 서버에서 `/craftmcp pair`를 실행합니다.

프록시 설정은 `plugins/craftmcp/config.yml`입니다(Paper와 달리 소문자).

## 프록시에서 AI가 할 수 있는 일 {#tools}

- `proxy_status`: 프록시의 버전, 메모리, 플레이어와 백엔드 서버별 응답 여부, 버전, 플레이어, 지연 시간.
- `list_players`: 플레이어와 접속한 서버, 핑, 버전.
- `performance`, `profile_server`, `player_info`, `list_plugins`, `plugin_updates`, `install_plugin`, `permissions`(프록시에 LuckPerms가 있을 때).
- 로그, 설정 파일(`velocity.toml`과 `plugins/`), 백업은 Paper와 같습니다.
- `glist`, `send` 같은 프록시 명령어를 `run_command`와 `schedule_command`로.

전체 목록은 [도구](/docs/tools#velocity)를 보세요.

## 프록시에서의 승인 {#approvals}

Velocity에는 OP가 없으므로 LuckPerms 같은 권한 플러그인으로 `craftmcp.approve`를 줍니다.

```
/lpv user Steve permission set craftmcp.approve true
```

프록시 콘솔은 언제든 답할 수 있습니다. 프록시의 위험한 명령어에는 `shutdown`, `send`, `kick`, `ban`, `server`, `alert` 등이 있습니다.

## 팁 {#tips}

- 각 설정에 `server-name`을 정해 두면 AI가 서버를 구분하기 쉽습니다(예: `lobby`, `survival`).
- 한 [프로젝트](/docs/dashboard#projects)로 묶고, 사용할 수 있는 AI 앱을 제한하세요.
