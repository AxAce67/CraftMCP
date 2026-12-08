# 설정

모든 설정은 `plugins/CraftMCP/config.yml`에 있습니다(Velocity는 `plugins/craftmcp/config.yml`). 바꾼 뒤에는 `/craftmcp reload`를 실행합니다.

## 연결 {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| 항목 | |
|---|---|
| `relay.url` | 서버가 연결하는 곳. [릴레이를 직접 운영](/docs/self-hosting)할 때만 바꿉니다 |
| `relay.token` | `/craftmcp pair`가 채웁니다. 이것이 있으면 여러분의 서버로 연결할 수 있으니 비밀로 하세요 |
| `server-name` | AI에게 보이는 이름. 비워 두면 서버 폴더 이름입니다 |

## 모드 {#levels}

```yaml
mode: ask
max-mode: auto
calls-per-minute: 60
```

| 항목 | |
|---|---|
| `mode` | `read`, `ask`, `auto`, `full` 중 하나. 대시보드에서 모드를 고르기 전까지와 [직접 운영하는 릴레이](/docs/self-hosting)에서 씁니다. [권한과 승인](/docs/levels#modes)을 보세요 |
| `max-mode` | 대시보드에서 고를 수 있는 가장 높은 모드 |
| `calls-per-minute` | AI 작업은 1분에 이 횟수까지 |

`mode`가 없으면 예전 `allowed-levels`를 읽습니다.

## 파일 {#files}

```yaml
files:
  allowed:
    - plugins/
    - config/
    - server.properties
    - bukkit.yml
    - spigot.yml
    - commands.yml
    - permissions.yml
    - help.yml
  denied:
    - plugins/CraftMCP/
    - plugins/.paper-remapped/
  max-size-kb: 512
```

| 항목 | |
|---|---|
| `files.allowed` | AI가 읽고 쓸 수 있는 경로. 폴더는 `/`로 끝납니다. 설정 파일 형식(`.yml`, `.properties`, `.json`, `.toml` 등)만 |
| `files.denied` | 허용한 폴더 안이라도 절대 열지 않는 곳 |
| `files.max-size-kb` | 이보다 큰 파일은 열지 않습니다 |

> 여기에 무엇을 적든 AI는 서버 폴더 밖으로 나가거나, 링크를 따라가거나, jar와 월드를 열 수 없습니다.

## 명령어 {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| 항목 | |
|---|---|
| `commands.dangerous` | 승인이 필요한 명령어. 네임스페이스 형태(`minecraft:op`)도 포함됩니다. `"co rollback"`은 첫 번째 인수가 `rollback`인 `co` 명령어를 뜻합니다 |
| `commands.output-ticks` | 명령어 출력을 모으는 시간(틱, 1틱 = 50밀리초) |

Paper의 기본 목록: `op`, `deop`, `stop`, `restart`, `reload`, `rl`, `ban`, `ban-ip`, `pardon`, `pardon-ip`, `kick`, `whitelist`, `save-off`, `kill`, `clear`, `fill`, `clone`, `setblock`, `execute`, `lp`, `luckperms`, `pex`, `permissions`, `plugman`, `worldedit`, `we`, `mv`, `multiverse-core`, `difficulty`, `gamerule`, `transfer`, 그리고 CoreProtect(`co`, `core`, `coreprotect`)의 롤백, 복원, 삭제, 되돌리기 명령어.

Velocity: `shutdown`, `end`, `stop`, `velocity`, `send`, `kick`, `ban`, `tempban`, `ipban`, `unban`, `lpv`, `luckpermsvelocity`, `lp`, `luckperms`, `plugman`, `alert`, `server`.

## 승인과 백업 {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| 항목 | |
|---|---|
| `approval.timeout-seconds` | 답을 기다리는 시간. 답이 없으면 실행하지 않습니다 |
| `backups.keep` | `plugins/CraftMCP/backups`에 남길 파일 백업 수 |
| `language` | 메시지 언어: `auto`(플레이어별 게임 언어), `en`, `ja` |

## 블록 로그 {#block-log}

CraftMCP는 `block_history`를 위해 누가 블록을 부수고, 놓고, 사용했는지(상자, 문, 버튼, 레버 등) 기록합니다. Paper에서는 CoreProtect가 없을 때만 기록하고, CoreProtect가 있으면 그 기록을 씁니다.

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| 항목 | |
|---|---|
| `block-log.enabled` | `false`: 아무것도 기록하지 않음 |
| `block-log.keep-days` | 기록을 보관할 일수(최대 365). CraftMCP 폴더의 `block-log/`에 하루 한 파일로 저장됩니다 |

## 월드 백업 {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| 설정 | |
|---|---|
| `world-backups.keep` | `backups/worlds`에 월드별로 남길 백업 수 |
| `world-backups.daily-at` | 매일 서버 시계로 이 시각에 백업. 예: `"04:00"`. 비우면 요청할 때만 |
| `world-backups.worlds` | 매일 백업에 포함할 월드. 비우면 전부 |

### 외부 저장소 {#storage}

월드 백업을 S3 호환 저장소(AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO 등)에도 복사할 수 있습니다. 디스크가 망가져도 백업은 남습니다.

```yaml
world-backups:
  storage:
    endpoint: "https://<account>.r2.cloudflarestorage.com"
    region: "auto"
    bucket: "minecraft-backups"
    access-key: "..."
    secret-key: "..."
```

| 설정 | |
|---|---|
| `storage.endpoint` | 저장소 주소. 비우면 쓰지 않습니다 |
| `storage.region` | 버킷의 리전. R2는 `auto` |
| `storage.bucket` | 버킷 |
| `storage.access-key`, `storage.secret-key` | 버킷에서 읽기·쓰기·목록·삭제를 할 수 있는 액세스 키. `secret-key` 대신 환경 변수 `CRAFTMCP_STORAGE_SECRET_KEY`도 쓸 수 있습니다 |
| `storage.prefix` | 파일 이름 앞에 붙는 것. 기본값은 서버 이름과 `/` |
| `storage.path-style` | `true`: `https://endpoint/bucket/file`. `false`: `https://bucket.endpoint/file` |
| `storage.keep` | 저장소에 남기는 월드별 사본 수. 기본값은 `keep`과 같습니다 |

저장소에만 있는 백업도 `list_world_backups`와 대시보드에 나오며, `restore_world`는 먼저 그것을 내려받습니다. AI는 `plugins/CraftMCP/`를 읽을 수 없으므로 키가 AI에게 넘어가지 않습니다.
