# 도구

AI가 사용할 수 있는 도구와 각각에 필요한 단계입니다. 도구는 AI가 스스로 고르므로 이름을 지정할 필요가 없습니다. [권한과 승인](/docs/levels)도 보세요.

## 상태와 렉 {#status}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `server_status` | 버전, TPS와 틱 시간, 메모리, 월드, 플러그인 | read |
| `performance` | 최근 100틱의 시간, 가비지 컬렉션, CPU, 스레드 | read |
| `profile_server` | 서버 스레드를 잠시 샘플링해 플러그인별, 작업 종류별, 가장 무거운 메서드별로 시간이 어디에 쓰이는지 보여 줌 | read |
| `world_stats` | 월드별 종류별 엔티티와 블록 엔티티, 가장 붐비는 청크, 렉 관련 설정 | read |
| `world_settings` | 각 월드의 게임 규칙, 난이도, 시간, 날씨, 스폰, 월드 경계 | read |

## 로그 {#logs}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `read_logs` | 최근 로그, 스택 트레이스가 포함된 오류와 경고, 텍스트 검색 | read |
| `search_logs` | 압축된 `.log.gz`를 포함한 최근 며칠간의 로그 검색 | read |

## 파일과 백업 {#files}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `list_files`, `read_file` | 허용한 폴더의 설정 파일. 비밀 값은 가립니다 | read |
| `write_file` | 설정 파일 쓰기. 예전 파일을 먼저 백업하고, 잘못된 YAML이나 JSON은 거부합니다 | modify |
| `list_backups`, `restore_backup` | 변경 전에 만든 백업과 변경 되돌리기 | read / modify |

어떤 파일을 허용할지는 [설정](/docs/config#files)에서 정합니다.

## 월드 {#worlds}

| 도구 | 하는 일 | 레벨 |
|---|---|---|
| `backup_world`, `list_world_backups` | 서버를 켠 채로 월드를 zip으로 압축. 월드별로 최신 5개를 보관하며, 매일 정해진 시각에 백업할 수도 있습니다([설정](/docs/config#worlds)) | modify / read |
| `restore_world` | 백업에서 월드를 되돌림. 일부 범위만 되돌릴 수도 있습니다 | dangerous |
| `cancel_world_restore` | 아직 실행되지 않은 되돌리기를 취소 | modify |
| `world_rule` | 시간이나 날씨를 변경. 난이도, 게임 규칙, 월드 경계도 바꿀 수 있습니다 | command / dangerous |

사용 중인 월드는 바꿀 수 없으므로, `restore_world`는 되돌리기를 예약하고 다음에 서버가 시작될 때 월드를 불러오기 전에 되돌립니다. 그다음 AI는 보통 공지를 곁들인 재시작을 예약합니다. 범위를 지정하면 그 범위를 포함하는 리전 파일(512 × 512 블록 단위)만 되돌리고 나머지는 그대로 둡니다. 되돌리기 전의 월드는 `backups/worlds/replaced`에 남으므로 직접 원래대로 돌릴 수도 있습니다.

## 플레이어 {#players}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `list_players` | 온라인 플레이어 | read |
| `player_info` | 온라인이든 아니든 한 플레이어: 마지막 접속, 플레이 시간, OP, 화이트리스트, 차단, 위치, 체력 | read |
| `access_lists` | 화이트리스트, OP, 차단 목록 | read |
| `player_inventory` | 온라인 플레이어의 인벤토리와 엔더 상자 | read |
| `message_players` | 모두에게 또는 한 플레이어에게 채팅 메시지를 보냄 | command |
| `give_item` | 접속 중인 플레이어에게 아이템을 줌 | command |
| `teleport_player` | 접속 중인 플레이어를 다른 플레이어에게 또는 좌표로 이동 | command |
| `moderate_player` | 플레이어 경고, 추방, 차단(기간 지정 또는 영구), 차단 해제 | command(경고) / dangerous |

## 플러그인 {#plugins}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `list_plugins` | 설치된 플러그인. 하나에 대해서는 상세 정보, 명령어, 권한 | read |
| `plugin_updates` | 설치된 플러그인의 새 버전을 [CraftShelf](https://shelf.aki.sh)와 Modrinth에서 찾기. Modrinth에 jar의 해시만 보냅니다 | read |
| `install_plugin` | CraftShelf나 Modrinth에서 플러그인 설치 또는 업데이트. 다운로드를 해시로 확인하고, 예전 jar는 `plugins/CraftMCP/old-jars`로 옮기며, 다음 재시작 때 적용됩니다 | dangerous |
| `update_craftmcp` | CraftMCP 자체를 GitHub 릴리스에서 업데이트(Paper, Velocity, Fabric, NeoForge). jar는 릴리스의 SHA-256과 대조하고, 예전 jar는 `old-jars`로 옮기며, 다음 재시작 때 적용됩니다. `check`를 붙이면 새 버전이 있는지만 답합니다 | dangerous(`check`면 read) |

## 명령어 {#commands}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `run_command` | 콘솔 명령어와 그 출력 | command / dangerous |
| `schedule_command` | 명령어를 나중에, 또는 몇 분마다 실행하고 먼저 플레이어에게 예고(예: 10분 뒤 재시작) | command / dangerous |
| `list_scheduled`, `cancel_scheduled` | 예약된 명령어 목록과 취소 | read / command |

[위험한 명령어 목록](/docs/config#commands)에 있는 명령어는 dangerous입니다. 예약은 파일에 저장되어 재시작한 뒤에도 남습니다. 서버가 꺼져 있는 동안 시각이 지난 1회성 예약은 취소됩니다. 예약은 최대 20개이고 반복 간격은 5분 이상입니다.

## 다른 플러그인과 함께 {#integrations}

해당 플러그인이 설치되어 있을 때만 나타납니다.

| 도구 | 필요한 것 | 하는 일 | 단계 |
|---|---|---|---|
| `block_history` | CoreProtect | 누가 언제 어디서 어떤 블록을 부수거나 놓거나 사용했는지 | read |
| `permissions` | LuckPerms | 그룹과 트랙, 그룹의 권한과 구성원, 플레이어의 그룹, 플레이어가 권한을 가졌는지 | read |

CoreProtect가 없어도 `block_history`는 CraftMCP 자체의 [블록 로그](/docs/config#block-log)를 읽으므로, Fabric과 NeoForge를 포함한 모든 서버에서 쓸 수 있습니다.

AI는 명령어(`run_command`)와 설정 파일(`read_file`, `write_file`)을 통해 어떤 플러그인이든 다룰 수 있습니다.

## Fabric·NeoForge {#mods}

Paper와 같은 도구를 쓰며, 플러그인 대신 모드를 다룹니다: `list_mods`, `mod_updates`, `install_mod`(CraftShelf나 Modrinth에서). [Fabric·NeoForge 서버](/docs/fabric)를 참고하세요.

## Velocity {#velocity}

프록시에도 같은 로그, 파일, 백업 도구가 있고, 추가로 다음이 있습니다.

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `proxy_status` | 프록시의 버전, 메모리, 플레이어와 백엔드 서버별 응답 여부, 버전, 플레이어, 지연 시간 | read |
| `list_players` | 프록시의 플레이어와 접속한 서버, 핑, 버전 | read |
| `player_info` | 한 플레이어: 접속한 서버, 연결 상태, 권한 보유 여부 | read |
| `list_plugins` | 프록시의 플러그인과 의존성 | read |
| `plugin_updates`, `install_plugin` | 프록시 플러그인의 CraftShelf 및 Modrinth 업데이트와 설치 | read / dangerous |
| `permissions` | 프록시에 LuckPerms가 있을 때 | read |
| `run_command`, `schedule_command` | `glist`, `send` 같은 프록시 명령어 | command / dangerous |
| `message_players` | 모두, 한 백엔드 서버의 플레이어, 또는 한 플레이어에게 채팅 메시지를 보냄 | command |
| `send_players` | 플레이어 한 명, 또는 한 백엔드 서버의 모두를 다른 서버로 옮김 | command / dangerous |
| `kick_player` | 플레이어를 프록시에서 연결 해제 | dangerous |
| `performance` | 프록시의 메모리, GC, CPU 부하, 스레드, 가동 시간 | read |
| `profile_server` | 프록시의 네트워크·이벤트 스레드를 샘플링해 플러그인별로 걸린 시간을 보여 줌 | read |
