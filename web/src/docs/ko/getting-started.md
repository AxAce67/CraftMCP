# 시작하기

CraftMCP는 Paper, Purpur, Folia, Velocity, Fabric, NeoForge 서버를 Claude나 ChatGPT 같은 AI 어시스턴트에 연결합니다. 준비는 5분 정도면 끝납니다.

> Paper, Purpur 또는 Folia 1.20.6 – 26.x, 또는 Velocity 3.4 이상과 Java 21 이상이 필요합니다(Velocity 4.x는 Java 25).

## 1. 플러그인 설치 {#install}

[다운로드 페이지](/download)에서 jar를 받아 서버의 `plugins/` 폴더에 넣고 서버를 재시작합니다.

- Paper, Purpur, Folia: `CraftMCP-Paper-<버전>.jar`
- Velocity: `CraftMCP-Velocity-<버전>.jar` ([Velocity 네트워크](/docs/velocity) 참고)
- Fabric·NeoForge: Minecraft 버전(1.21.1 – 26.4.1, NeoForge는 26.3까지)에 맞는 `CraftMCP-Fabric-<버전>+<minecraft>.jar` 또는 `CraftMCP-NeoForge-<버전>+<minecraft>.jar`를 `mods/`에([Fabric·NeoForge 서버](/docs/fabric) 참고)

처음 시작하면 CraftMCP가 `plugins/CraftMCP/config.yml`을 만듭니다. 지금은 아무것도 바꾸지 않아도 됩니다.

## 2. 서버 연결 {#pair}

콘솔에서, 또는 게임 안에서 OP로 다음을 실행합니다.

```
/craftmcp pair
```

코드와 링크가 표시됩니다. 링크를 열어 로그인(이메일 코드, 패스키, Discord, GitHub, Google)하고 확인하면 서버가 계정에 연결됩니다. 코드는 10분 동안 유효합니다.

`/craftmcp status`로 연결을 확인할 수 있습니다.

> 서버가 CraftMCP로 바깥 방향으로 연결하므로 포트를 열 필요가 없습니다.

## 3. AI에 추가 {#connect}

이 URL을 AI 클라이언트에 원격 MCP 서버로 추가합니다. 처음에는 클라이언트가 브라우저를 열어 로그인하고 사용할 서버를 고르게 합니다.

:::clients

그 밖의 클라이언트: 위 URL을 원격(HTTP) MCP 서버로 추가하세요.

## 4. 요청해 보기 {#ask}

평소 말투로 AI에게 말하세요. 필요한 도구는 AI가 고릅니다.

- "오늘 아침부터 서버가 느려. 원인을 찾아 줘."
- "업데이트가 있는 플러그인은? 업데이트하고 오늘 밤 4시에 재시작해 줘."
- "어제 스폰 근처 블록을 부순 사람은 누구야?" (CoreProtect가 있을 때)
- "시야 거리를 8로 바꾸고 변경 내용을 보여 줘."
- "월드를 백업하고 크기를 알려 줘."

서버는 처음에 '먼저 확인' 모드입니다. AI는 상태를 보고 설정 파일을 편집(먼저 백업)할 수 있으며, 명령어와 위험한 작업은 승인을 기다립니다. 모드는 대시보드에서 바꿀 수 있습니다. [권한과 승인](/docs/levels)을 보세요.
