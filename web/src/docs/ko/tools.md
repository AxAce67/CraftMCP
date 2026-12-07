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
| `backup_world`, `list_world_backups` | 서버를 켠 채로 월드를 zip으로 압축(월드별로 최신 5개 보관) | modify / read |

어떤 파일을 허용할지는 [설정](/docs/config#files)에서 정합니다.

## 플레이어 {#players}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `list_players` | 온라인 플레이어 | read |
| `player_info` | 온라인이든 아니든 한 플레이어: 마지막 접속, 플레이 시간, OP, 화이트리스트, 차단, 위치, 체력 | read |
| `access_lists` | 화이트리스트, OP, 차단 목록 | read |
| `player_inventory` | 온라인 플레이어의 인벤토리와 엔더 상자 | read |

## 플러그인 {#plugins}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `list_plugins` | 설치된 플러그인. 하나에 대해서는 상세 정보, 명령어, 권한 | read |
| `plugin_updates` | 설치된 플러그인의 Modrinth 새 버전. jar의 해시만 보냅니다 | read |
| `install_plugin` | Modrinth에서 플러그인 설치 또는 업데이트. 다운로드를 해시로 확인하고, 예전 jar는 `plugins/CraftMCP/old-jars`로 옮기며, 다음 재시작 때 적용됩니다 | dangerous |

## 명령어 {#commands}

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `run_command` | 콘솔 명령어와 그 출력 | command / dangerous |
| `schedule_command` | 명령어를 나중에, 또는 몇 분마다 실행하고 먼저 플레이어에게 예고(예: 10분 뒤 재시작) | command / dangerous |
| `list_scheduled`, `cancel_scheduled` | 예약된 명령어 목록과 취소 | read / command |

[위험한 명령어 목록](/docs/config#commands)에 있는 명령어는 dangerous입니다. 예약은 메모리에만 남으므로 재시작하면 사라집니다. 예약은 최대 20개이고 반복 간격은 5분 이상입니다.

## 다른 플러그인과 함께 {#integrations}

해당 플러그인이 설치되어 있을 때만 나타납니다.

| 도구 | 필요한 것 | 하는 일 | 단계 |
|---|---|---|---|
| `block_history` | CoreProtect | 누가 언제 어디서 어떤 블록을 부수거나 놓거나 사용했는지 | read |
| `permissions` | LuckPerms | 그룹과 트랙, 그룹의 권한과 구성원, 플레이어의 그룹, 플레이어가 권한을 가졌는지 | read |

AI는 명령어(`run_command`)와 설정 파일(`read_file`, `write_file`)을 통해 어떤 플러그인이든 다룰 수 있습니다.

## Velocity {#velocity}

프록시에도 같은 로그, 파일, 백업 도구가 있고, 추가로 다음이 있습니다.

| 도구 | 하는 일 | 단계 |
|---|---|---|
| `proxy_status` | 프록시의 버전, 메모리, 플레이어와 백엔드 서버별 응답 여부, 버전, 플레이어, 지연 시간 | read |
| `list_players` | 프록시의 플레이어와 접속한 서버, 핑, 버전 | read |
| `player_info` | 한 플레이어: 접속한 서버, 연결 상태, 권한 보유 여부 | read |
| `list_plugins` | 프록시의 플러그인과 의존성 | read |
| `plugin_updates`, `install_plugin` | 프록시 플러그인의 Modrinth 업데이트와 설치 | read / dangerous |
| `permissions` | 프록시에 LuckPerms가 있을 때 | read |
| `run_command`, `schedule_command` | `glist`, `send` 같은 프록시 명령어 | command / dangerous |
