# 명령어와 권한

## 명령어 {#commands}

`/craftmcp`(또는 `/cmcp`)는 콘솔과 게임 안에서 모두 쓸 수 있습니다.

| 명령어 | 하는 일 | 권한 |
|---|---|---|
| `/craftmcp status` | 연결 여부, 서버 이름, 릴레이, 허용한 단계 | `craftmcp.admin` |
| `/craftmcp pair` | 서버를 계정에 연결하는 코드와 링크 표시 | `craftmcp.admin` |
| `/craftmcp approve <번호>` | 대기 중인 작업 승인 | `craftmcp.approve` |
| `/craftmcp deny <번호>` | 대기 중인 작업 거부 | `craftmcp.approve` |
| `/craftmcp backup [월드]` | 지금 월드를 백업(하나만도 가능) | `craftmcp.admin` |
| `/craftmcp reload` | `config.yml`을 다시 읽고 다시 연결 | `craftmcp.admin` |

`/craftmcp`만 입력하면 `/craftmcp status`와 같습니다.

## 권한 {#permissions}

| 권한 | | 기본값 |
|---|---|---|
| `craftmcp.admin` | 상태 확인, 페어링, 다시 불러오기. `craftmcp.approve`를 포함합니다 | OP |
| `craftmcp.approve` | 위험한 작업에 대해 질문을 받고 답할 수 있음 | OP |

Velocity에는 OP가 없으므로 LuckPerms 같은 권한 플러그인으로 줍니다. 콘솔은 언제나 모든 명령어를 쓸 수 있습니다.

## 파일 {#files}

| 경로 | |
|---|---|
| `plugins/CraftMCP/config.yml` | [설정](/docs/config) |
| `plugins/CraftMCP/audit.log` | 모든 AI 호출: 시간, 앱, 도구, 인수, 결과 |
| `plugins/CraftMCP/backups/` | 변경 전의 설정 파일 |
| `plugins/CraftMCP/old-jars/` | `install_plugin`으로 교체된 플러그인 jar |
| `backups/worlds/` | `backup_world`로 만든 월드 백업 |
