# Fabric·NeoForge 서버

CraftMCP는 Fabric과 NeoForge용 서버 모드로도 제공됩니다. 연결 방법, 사용할 수 있는 도구, 안전 장치(레벨, 승인, 감사 로그, 변경 전 백업)는 Paper 플러그인과 같습니다.

## 설치 {#install}

1. Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2 또는 26.3용 Fabric 서버([Fabric API](https://modrinth.com/mod/fabric-api) 포함)나 NeoForge 서버가 필요합니다. Minecraft 1.21.x는 Java 21 이상, 26.x는 Java 25가 필요합니다.
2. [다운로드 페이지](/download)에서 로더와 Minecraft 버전을 고릅니다: `CraftMCP-Fabric-<버전>+<minecraft>.jar` 또는 `CraftMCP-NeoForge-<버전>+<minecraft>.jar`. `mods/`에 넣고(Fabric에서는 Fabric API도) 서버를 재시작합니다.
3. 콘솔이나 게임에서 `/craftmcp pair`를 실행하고 표시된 링크를 엽니다.

설정 파일은 `config/craftmcp/config.yml`입니다. 항목은 Paper와 같습니다([설정](/docs/config)). AI가 쓸 수 있는 파일은 기본으로 `config/`와 `server.properties`입니다.

## 명령어와 승인 {#commands}

`/craftmcp`(`/cmcp`)는 권한 레벨 4 관리자용입니다: `status`, `pair`, `backup`, `reload`. 권한 레벨 3 이상의 관리자는 게임 안의 버튼이나 `/craftmcp approve <id>`, `/craftmcp deny <id>`로 승인 요청에 답할 수 있습니다. 콘솔에서는 언제든지 답할 수 있습니다.

## AI가 할 수 있는 일 {#tools}

Paper와 같은 [도구](/docs/tools)를 쓰며, 플러그인 대신 모드를 다룹니다.

- `list_mods`: 모든 모드, 또는 한 모드의 설명, 제작자, 의존성, jar, 설정 파일.
- `mod_updates`와 `install_mod`: 이 로더와 Minecraft 버전용 새 버전을 CraftShelf와 Modrinth에서 찾아 설치합니다(이전 jar는 `config/craftmcp/old-jars`로 옮깁니다).
- `profile_server`는 모드별로 걸린 시간을 보여 줍니다.
- 모드용 CoreProtect가 없으므로 `block_history`는 CraftMCP 자체의 [블록 로그](/docs/config#block-log)를 읽습니다.

## Paper와의 차이 {#differences}

- 월드는 모든 차원을 담은 하나의 폴더이므로 백업은 월드 전체입니다. 그래도 한 차원 안의 영역만 되돌릴 수 있습니다(`dimension`, 예: `the_nether`).
- 게임 규칙 이름은 Minecraft 버전을 따릅니다. 1.21.11 이전은 `keepInventory`, 1.21.11부터는 `keep_inventory`입니다.
- 게임 안의 작업은 바닐라 명령어로 실행되므로, 그 명령어의 응답이 그대로 돌아옵니다.
