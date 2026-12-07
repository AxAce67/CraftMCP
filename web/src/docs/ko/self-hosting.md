# 릴레이 직접 운영

릴레이는 AI와 서버 사이를 잇는 부분입니다. craftmcp.aki.sh의 호스팅 버전을 쓰거나, 같은 오픈 소스 코드를 직접 실행할 수 있습니다.

> 직접 운영하는 릴레이에는 계정, 대시보드, 알림이 없습니다. 서버용 토큰 하나와 AI 클라이언트용 토큰 하나만 있습니다.

## 시작 {#start}

Node.js 22 이상이 필요합니다.

```bash
git clone https://github.com/AxAce67/CraftMCP
cd CraftMCP/relay
pnpm install && pnpm build
node dist/main.js
```

처음 시작하면 토큰 두 개가 든 `craftmcp-relay.json`이 만들어지고, 무엇을 어디에 넣을지 표시됩니다. 기본으로 `127.0.0.1:8787`에서 기다립니다.

| 환경 변수 | |
|---|---|
| `CRAFTMCP_HOST`, `CRAFTMCP_PORT` | 기다릴 주소 |
| `CRAFTMCP_AGENT_TOKEN` | 서버가 연결할 때 쓰는 토큰 |
| `CRAFTMCP_CLIENT_TOKEN` | AI 클라이언트가 쓰는 토큰 |
| `CRAFTMCP_TIMEOUT_MS` | 도구의 응답을 기다리는 시간(기본 120초) |

## 서버 연결 {#server}

`plugins/CraftMCP/config.yml`에 적습니다.

```yaml title="plugins/CraftMCP/config.yml"
relay:
  url: "ws://127.0.0.1:8787/agent"
  token: "<agentToken>"
```

그다음 `/craftmcp reload`와 `/craftmcp status`를 실행합니다. 릴레이가 HTTPS 뒤에 있으면 `wss://`를 씁니다.

## AI 연결 {#client}

클라이언트 토큰을 붙여 HTTP MCP 서버로 추가합니다. 예를 들어 Claude Code에서는 다음과 같습니다.

```bash
claude mcp add --transport http craftmcp http://127.0.0.1:8787/mcp \
  --header "Authorization: Bearer <clientToken>"
```

stdio만 쓰는 클라이언트는 대신 `--stdio`로 릴레이를 시작할 수 있습니다.

## 인터넷에 공개 {#public}

다른 곳에서 릴레이에 접속하려면 HTTPS 리버스 프록시(Caddy, nginx, Cloudflare Tunnel 등) 뒤에 두고 두 토큰을 비밀로 지키세요. 권한과 승인은 어느 릴레이에 연결하든 각 서버의 플러그인이 지킵니다.
