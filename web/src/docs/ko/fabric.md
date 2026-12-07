# Fabric 서버

CraftMCP는 Fabric 서버용 Mod로도 쓸 수 있습니다. 연결 방법은 Paper 플러그인과 같고, 단계, 승인, 작업 기록, 변경 전 백업 같은 안전 장치도 그대로입니다.

## 설치 {#install}

1. Minecraft 26.3용 Fabric 서버, [Fabric API](https://modrinth.com/mod/fabric-api), Java 25가 필요합니다.
2. `CraftMCP-Fabric-<버전>.jar`와 Fabric API를 `mods/`에 넣고 서버를 재시작합니다.
3. 콘솔이나 게임 안에서 `/craftmcp pair`를 실행하고, 표시된 링크를 엽니다.

설정 파일은 `config/craftmcp/config.yml`입니다. 설정 항목은 Paper와 같습니다([설정](/docs/config)). AI가 다룰 수 있는 파일은 기본으로 `config/`와 `server.properties`입니다.

## 명령어와 승인 {#commands}

`/craftmcp`(`/cmcp`)는 권한 레벨 4 관리자용입니다: `status`, `pair`, `backup`, `reload`. 권한 레벨 3 이상의 관리자는 게임 안의 버튼이나 `/craftmcp approve <id>`, `/craftmcp deny <id>`로 승인 요청에 답할 수 있습니다. 콘솔에서는 언제든지 답할 수 있습니다.

## AI가 할 수 있는 일 {#tools}

- `server_status`, `performance`, `list_players`, `list_mods`, `access_lists`
- `run_command`와 `schedule_command`(위험한 명령어는 Paper와 같음)
- `message_players`, `give_item`, `teleport_player`, `moderate_player`, `world_rule`
- 월드 백업: `backup_world`, `list_world_backups`, `restore_world`, `cancel_world_restore`, S3 호환 저장소로의 복사
- 로그, 설정 파일과 그 백업, LuckPerms가 있으면 `permissions`

## Paper와의 차이 {#differences}

- Fabric 월드는 모든 차원을 하나의 폴더에 담고 있어서, 백업은 월드 전체이고 되돌리는 것도 월드 전체만 가능합니다(범위만 되돌릴 수 없습니다).
- 차단은 영구적입니다. Fabric에서는 `moderate_player`에 기간을 정할 수 없습니다.
- 플러그인 관련 도구(`list_plugins`, `install_plugin`)는 없고, `world_stats`, `profile_server`, `player_info`, `player_inventory`, `block_history`도 아직 없습니다.
- 게임 안 작업은 바닐라 명령어로 실행되므로, 결과도 그 명령어의 응답입니다.
