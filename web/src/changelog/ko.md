## 0.5.2

### 수정

- Paper와 Velocity용 jar 파일에 bStats 라이선스를 포함했습니다

## 0.5.1

### 수정

- 폴더 이름이 비슷한 월드 두 개를 복원하면 원본 월드의 보관 사본이 다른 사본을 덮어쓸 수 있었습니다
- 복원 도중 서버가 중단되면 다시 시작할 때 이미 끝난 복원을 반복하거나 월드가 누락될 수 있었습니다
- 승인 번호를 다시 사용하면 이전 요청의 유효 기간이 끝날 때 새 요청까지 취소될 수 있었습니다

## 0.5.0

### 추가

- Fabric은 Minecraft 1.21.1부터 26.4.1까지, NeoForge는 1.21.1부터 26.3까지 모든 버전을 지원합니다. 새로 추가된 버전은 1.21.2~1.21.10, 26.1, 26.1.1이며, Fabric은 26.4와 26.4.1도 추가되었습니다

## 0.4.9

### 수정

- 서버가 아직 쓰고 있는 파일이 월드 백업에 들어가, 복원한 뒤 읽지 못하는 경우가 있었습니다

## 0.4.8

### 추가

- `plugin_updates`와 `install_plugin`으로 CraftShelf(shelf.aki.sh)에서도 플러그인을 찾아 설치할 수 있습니다. Fabric과 NeoForge에서는 `mod_updates`와 `install_mod`입니다

### 변경

- CraftShelf와 Modrinth 양쪽에 있는 것은 CraftShelf에서 가져옵니다

### 수정

- `config.yml`에 오류가 있을 때 `/craftmcp reload`를 실행하면 연결이 끊겼습니다
- Paper에서 `config.yml`에 오류가 있을 때 `/craftmcp pair`를 실행하면 파일을 덮어썼습니다
- Fabric과 NeoForge에서 `config.yml`에 오류가 있으면 서버가 시작되지 않을 수 있었습니다

## 0.4.7

### 변경

- 채팅 모양을 새로 바꿨습니다. 성공했는지 기호로 알 수 있고, `/craftmcp status`와 도움말이 읽기 쉬워졌으며, 명령어를 눌러 쓸 수 있습니다
- Velocity의 도움말에 서버에서만 쓸 수 있는 `backup`이 더 이상 나오지 않습니다

## 0.4.6

### 변경

- `spigot.yml`과 `config/paper-global.yml`을 바꾸려면 이제 승인이 필요합니다
- 승인 요청에 AI가 요청한 내용이 모두 표시되며, 파일과 플러그인 이름은 항상 실제 이름입니다. 기간이 분명하지 않은 차단은 거부합니다
- 새 서버에서는 `worldborder set`, `fillbiome`, `place`, `damage` 등도 확인합니다. 기존 서버에서는 `config.yml`의 `commands.dangerous`에 추가하세요
- `max-mode`가 알 수 없는 값이면 이제 `full`이 아니라 `mode`와 같습니다

### 수정

- AI가 서버 로그에서 번호를 읽어 자신의 요청을 스스로 승인할 수 있었습니다. ‘자동’ 모드를 쓴다면 업데이트하세요
- `return run`, `commands.yml`의 별칭, 명령어의 다른 이름을 쓰면 승인 검사를 빠져나갈 수 있었습니다. 누르면 명령어가 실행되는 채팅과 명령 블록도 확인합니다
- 연결이 조용히 끊기면 플러그인이 알아차리지 못했습니다. 이제 약 2분 안에 다시 연결합니다. 같은 토큰을 쓰는 서버 두 대(복사한 폴더)가 서로를 계속 끊는 일도 없어졌습니다
- `read_logs`가 깨진 문자가 있는 로그를 읽지 못했고, 검색하면 관련 없는 오류도 나왔습니다
- 일부 AI 앱이 "unknown client"로 표시되었습니다

## 0.4.5

### 추가

- Paper와 Velocity 버전은 익명 사용 통계를 bStats로 보냅니다. 끄려면 `plugins/bStats/config.yml`(Velocity는 `config.txt`)에서 설정하세요

### 수정

- 콘솔 명령어를 쓰는 방식에 따라 승인을 요청하거나 명령을 거부하는 검사를 빠져나갈 수 있었습니다. 예약한 명령어도 똑같이 검사하며, ‘보기만’ 모드에서는 실행하지 않습니다
- 설정 파일의 비밀번호, 토큰, 웹훅 주소 일부가 AI에게 숨겨지지 않았습니다
- 월드 백업에서 읽지 못한 파일이 있으면 알려 줍니다. 오래된 백업을 지울 때는 CraftMCP가 만든 것만 지웁니다
- 영역 복원이 중간에 실패하면 월드를 원래 상태로 되돌립니다. 별도 파일에 저장되는 큰 청크도 복원합니다
- 잘못된 연결 하나로 중계 서버 전체가 멈출 수 있었습니다. 직접 중계 서버를 운영한다면 업데이트하세요

## 0.4.4

이 버전 이전에 26.1 이상에서 만든 백업에는 오버월드만 들어 있습니다. 업데이트한 뒤 백업을 다시 만드세요.

### 수정

- Paper 26.1 이상에서 월드 백업에 오버월드 지형만 들어 있었습니다. 26.1부터 네더, 엔드, `level.dat`, 플레이어 데이터가 월드 폴더 안에 있는데 이것들이 빠져 있어서, 복원해도 되돌아오지 않았습니다. 이제 월드 폴더 전체를 한 번에 백업하고 복원하며, 영역 복원에서는 그 영역이 있는 차원(예: `world_nether`)을 지정합니다

## 0.4.3

중계 서버는 0.4.1과 0.4.2의 `update_craftmcp`를 실행하지 않습니다. 이 두 버전은 한 번만 jar를 직접 바꿔 주세요. 0.4.3부터는 업데이트 버튼을 쓸 수 있습니다.

### 수정

- Paper와 Velocity에서 `update_craftmcp`(대시보드의 업데이트 버튼)가 이전 jar를 옮긴 뒤 실패해, 새 jar가 들어가지 않고 CraftMCP가 사라졌습니다. `install_plugin`으로 플러그인을 업데이트할 때도 같은 식으로 jar가 사라질 수 있었습니다. 이제 jar 교체는 중간에 실패하면 이전 jar를 되돌려 놓습니다

## 0.4.2

대시보드에서 전체 권한을 바로 고를 수 있게 되었습니다.

### 변경

- `max-mode`의 기본값이 `full`이 되었습니다. 전체 권한을 고르면 확인 창이 뜨고, 패스키나 이메일 코드로 본인 확인을 한 번 더 합니다
- 전체 권한을 켜면 다른 알림 설정과 관계없이 계정 이메일 주소로 알림이 갑니다
- 기존 서버의 `config.yml`에는 `max-mode: auto`라고 적혀 있습니다. 대시보드에서 전체 권한을 고르려면 `full`로 바꾸고 `/craftmcp reload`를 실행하세요
- 대시보드는 서버의 온라인·오프라인, 모드 변경, 승인 대기를 새로 고침 없이 바로 보여 줍니다. "5초 전" 같은 시간도 계속 갱신됩니다

## 0.4.1

CraftMCP를 대시보드나 AI로 업데이트할 수 있게 되었습니다.

### 추가

- 새 도구 `update_craftmcp`: CraftMCP 자체를 GitHub 릴리스에서 업데이트합니다(Paper, Velocity, Fabric, NeoForge). 서버에 맞는 jar(모드는 Minecraft 버전도)를 골라 릴리스의 SHA-256과 대조하고, 예전 jar는 `old-jars`로 옮깁니다. 플러그인 설치처럼 승인이 필요하며, 다음 재시작 때 적용됩니다
- 새 CraftMCP가 나오면 대시보드의 서버 목록과 서버 페이지에 표시되고, 버튼으로 업데이트할 수 있습니다

## 0.4.0

AI에게 얼마나 맡길지를 대시보드에서 서버마다 고를 수 있게 되었습니다.

### 추가

- 모드는 보기만, 먼저 확인, 자동, 전체 권한 네 가지입니다. 기본인 '먼저 확인'은 설정 파일 수정을 AI에게 맡기고, 콘솔 명령어와 위험한 작업은 승인을 기다립니다. '자동'은 위험한 작업만, '전체 권한'은 아무것도 승인을 기다리지 않습니다
- 모드는 대시보드의 서버 페이지에서 고릅니다. 재시작이나 파일 수정 없이 바로 적용됩니다
- 대시보드에서 고를 수 있는 것은 서버 `config.yml`의 `max-mode`(기본 `auto`)까지입니다. 전체 권한은 서버에서 이 값을 올려야 고를 수 있으므로, CraftMCP 계정을 빼앗겨도 AI에게 무엇이든 시킬 수는 없습니다

### 변경

- `allowed-levels`는 `mode`로 바뀌었습니다. 예전 설정도 그대로 쓸 수 있습니다. `[read]`는 보기만, `[read, modify]`는 먼저 확인, `command`가 들어 있으면 자동이 됩니다
- `force-key-authentication = true` 같은 설정이나 파일 위치를 가리키는 키를 더는 비밀 값으로 숨기지 않습니다. `author` 같은 단어도 비밀로 보지 않습니다
- 대시보드를 보기 쉽게 바꿨습니다. 서버 페이지는 탭(개요, 월드, 기록, 기능, 설정)으로 나눴습니다. AI가 지금 하는 일은 '작업 기록'으로 옮겼고, 그곳과 서버의 '기록' 탭, 서버 목록의 숫자는 새로고침 없이 갱신됩니다. MCP 서버 URL은 'AI 앱'에 두고, 서버 목록에는 AI 앱을 연결하기 전까지만 표시합니다

## 0.3.2

파일 수정 내용을 보고 나서 승인할 수 있게 되었습니다.

### 추가

- AI가 승인이 필요한 설정 파일을 수정하려고 하면, 대시보드의 승인 대기에 바뀌는 줄(차이)이 표시됩니다. 지워지는 줄은 빨간색, 추가되는 줄은 초록색입니다. 비밀번호 등 비밀 값은 AI에게 보여 줄 때와 같이 숨긴 채입니다
- 게임 안과 콘솔에서는 파일 이름과 바뀌는 줄 수가 표시됩니다. 예: `write_file server.properties (+2 -2 lines)`

## 0.3.1

보안 수정입니다. 가능한 한 빨리 업데이트하세요.

### 변경

- 권한과 접근을 정하는 파일을 수정하려면, `modify`를 허용했더라도 `dangerous` 단계와 매번 관리자의 승인이 필요합니다: `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml`, 그리고 LuckPerms, Essentials, GroupManager, Geyser, Floodgate 같은 플러그인의 폴더. 이전에는 `modify`만으로 수정할 수 있어서, 예를 들어 누구나 `op`를 쓰게 만들 수 있었습니다
- `op`, `deop`, `stop`, `execute`, `function`, `schedule`, `sudo`, `lp`, `lpv`, `lpb`, `shutdown`, `end`, `velocity reload` 등은 예전 `config.yml`의 `commands.dangerous`에 없어도 반드시 승인이 필요합니다
- 파일 수정의 승인 요청에는 파일 전체 대신 경로와 크기를 표시합니다

### 수정

- 아직 없는 폴더 안의 파일을, 서버 폴더 밖을 가리키는 심볼릭 링크를 통해 쓸 수 없게 했습니다

## 0.3.0

어느 서버에서나 같은 도구를 쓸 수 있습니다.

### 추가

- NeoForge 지원: Fabric 버전처럼 서버에만 설치하는 모드입니다
- Fabric과 NeoForge가 이제 Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2, 26.3에서 동작하며, 버전마다 jar가 따로 있습니다(`CraftMCP-Fabric-0.3.0+1.21.1.jar` 등). 다운로드 페이지에서 Minecraft 버전을 고릅니다
- 모드에도 Paper와 같은 도구가 있습니다: `world_stats`, `world_settings`, `profile_server`(모드별 시간), `player_info`, `player_inventory`, `block_history`, 상세 정보가 있는 `list_mods`, Modrinth에서 가져오는 `mod_updates`와 `install_mod`, 기한이 있는 차단, 한 차원에서의 영역 복원(`dimension`)
- `block_history`를 CoreProtect 없이도 쓸 수 있습니다. CraftMCP가 직접 블록 로그(누가 어떤 블록을 부수고, 놓고, 사용했는지)를 남깁니다. 기본값은 하루에 파일 하나, 30일 보관입니다(`config.yml`의 `block-log`). CoreProtect가 설치되어 있으면 전처럼 CoreProtect를 사용합니다
- Velocity: `performance`(프록시의 메모리, 가비지 컬렉션, CPU, 스레드)와 `profile_server`(프록시의 네트워크·이벤트 스레드에서 플러그인별 시간)를 추가했습니다
- `/download/fabric/<minecraft>`와 `/download/neoforge/<minecraft>`는 해당 Minecraft 버전의 최신 jar로 연결됩니다

## 0.2.0

월드와 게임.

### 추가

- `restore_world`: 백업에서 월드를 되돌립니다. 일부 영역만(리전 파일 단위) 되돌릴 수도 있습니다. 서버가 실행 중일 때 예약하고, 다음 시작 시 월드를 불러오기 전에 진행합니다. 원래 월드는 `backups/worlds/replaced`에 남습니다. 승인이 필요합니다. `cancel_world_restore`로 예약을 취소합니다
- 매일 월드 백업: `config.yml`의 `world-backups.daily-at`(예: `"04:00"`), `world-backups.keep`, `world-backups.worlds`. `/craftmcp backup [world]`로 바로 백업합니다
- 게임용 새 도구: `message_players`, `give_item`, `teleport_player`, `moderate_player`(경고, 추방, 기한 또는 영구 차단, 차단 해제), `world_rule`(시간, 날씨, 난이도, 게임 규칙, 월드 경계). 추방, 차단, 난이도, 게임 규칙, 경계에는 승인이 필요합니다
- `/craftmcp status`에 예약된 월드 복원이 표시됩니다
- Velocity: `message_players`(모두, 백엔드 서버 하나, 또는 플레이어 한 명), `send_players`(플레이어 한 명, 또는 한 서버의 모두, 승인 필요), `kick_player`
- Fabric 지원: Minecraft 26.3용 서버 모드입니다(Fabric API, Java 25 필요). 상태, 성능, 플레이어, 모드, 접근 목록, 콘솔과 예약 명령, 게임 내 동작, 월드 백업과 복원(월드 전체), S3 복사, 파일과 로그를 지원하며, 레벨·승인·감사 로그도 같습니다. `/craftmcp`는 게임과 콘솔에서 쓸 수 있습니다
- Folia 지원: Paper 플러그인이 Folia에서도 동작합니다. 플레이어에 대한 작업은 그 플레이어의 리전에서 실행되고, `performance`는 리전별 TPS를, `profile_server`는 리전 스레드를 샘플링합니다. Folia는 요청 시 월드를 저장할 수 없으므로, 그곳의 월드 백업에는 마지막 자동 저장 내용이 들어갑니다
- 월드 백업을 S3 호환 스토리지(AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO 등)에도 복사할 수 있고, 보관 개수를 따로 정할 수 있습니다. 스토리지에만 있는 백업도 `restore_world`가 목록에 보여 주고 가져옵니다
- 대시보드: AI의 도구 호출을 실행 중에 보는 화면(개요와 각 서버), 그리고 각 서버 페이지의 월드 백업(지금 백업, 월드 되돌리기(그 자리 또는 게임에서 승인), 예약 취소)을 추가했습니다

### 변경

- 예약된 명령이 저장되어 재시작 후에도 남습니다. 서버가 꺼져 있는 동안 시간이 지난 일회성 명령은 버리고, 반복 명령은 다음 시간으로 넘어갑니다
- 설정의 거부 목록을 바꿔도 AI는 `plugins/CraftMCP/`를 절대 읽을 수 없습니다
- `world_rule`, `moderate_player`, `send_players`의 기본 레벨이 command가 되어, command는 허용하고 dangerous는 허용하지 않는 서버에서도 위험하지 않은 부분은 쓸 수 있습니다

### 수정

- Velocity에서 `list_players`를 서버로 거를 수 없었습니다. 릴레이가 `server` 인수를 Minecraft 서버 선택에 쓰기 때문입니다. 이제 필터 이름은 `backend`입니다

## 0.1.0

첫 릴리스입니다.

### 추가

- 서버를 CraftMCP에 연결하는 Paper, Purpur(1.20.6 – 26.x)와 Velocity(3.4+) 플러그인. 포트를 열 필요가 없습니다
- AI용 도구: 서버 상태와 로그, 렉을 찾는 스택 프로파일러, 플레이어와 인벤토리, 월드 설정, 설정 파일(변경 전마다 백업), 콘솔 명령, 카운트다운이 있는 예약 명령
- 플러그인: Modrinth에서 업데이트를 찾아 승인 후 설치
- CoreProtect가 있으면: 누가 블록을 바꿨는지. LuckPerms가 있으면: 그룹과 권한
- Zip 파일로 월드 백업
- 네 가지 레벨(read, modify, command, dangerous)을 `plugins/CraftMCP/config.yml`에서 설정. 위험한 명령은 게임, 콘솔, 대시보드에서의 승인을 기다립니다
