# 권한과 승인

AI가 각 서버에서 무엇을 할 수 있는지는 여러분이 정합니다. AI가 직접 바꿀 수는 없습니다.

## 네 가지 모드 {#modes}

[대시보드](/docs/dashboard)의 서버 페이지에서 서버마다 고릅니다. 바로 적용됩니다.

| 모드 | 보기 | 설정 파일 수정 | 콘솔 명령어 | 위험한 작업 |
|---|---|---|---|---|
| 보기만 (`read`) | ✓ | — | — | — |
| 먼저 확인 (`ask`) | ✓ | ✓ | 승인 | 승인 |
| 자동 (`auto`) | ✓ | ✓ | ✓ | 승인 |
| 전체 권한 (`full`) | ✓ | ✓ | ✓ | ✓ |

처음에는 '먼저 확인'입니다.

### 고를 수 있는 가장 높은 모드 {#max-mode}

대시보드에서는 `plugins/CraftMCP/config.yml`의 `max-mode`까지 고를 수 있습니다. 처음 값은 `full`이라 네 가지 모두 고를 수 있습니다. 전체 권한을 고르면 확인 창이 뜨고, 패스키나 이메일 코드로 본인 확인을 한 번 더 합니다. 전체 권한을 켜면 계정 이메일 주소로 알림이 갑니다. 본인 확인 후 5분 동안은 확인만으로 계속 바꿀 수 있고, 연달아 바꾼 것은 알림 한 통으로 묶습니다. 빼앗긴 세션만으로는 켤 수 없고, 모르는 사이에 바뀌지도 않습니다. 대시보드에서 전체 권한을 아예 고르지 못하게 하려면 `max-mode`를 `auto`로 하세요.

```yaml title="plugins/CraftMCP/config.yml"
mode: ask        # 대시보드에서 고르기 전까지의 모드
max-mode: auto   # 대시보드에서 전체 권한을 고르지 못하게 함
```

그다음 `/craftmcp reload`를 실행합니다. 0.4.0 이전 설정도 그대로 쓸 수 있습니다. `allowed-levels: [read]`는 '보기만', `[read, modify]`는 '먼저 확인', `command`가 들어 있으면 '자동'이 됩니다.

## 작업의 단계 {#levels}

| 단계 | AI가 할 수 있는 일 |
|---|---|
| `read` | 상태, 로그, 플레이어, 플러그인, 설정 파일 보기 |
| `modify` | 설정 파일 수정(먼저 백업), 백업에서 복원, 월드 백업 |
| `command` | 콘솔 명령어 실행과 예약 |
| `dangerous` | `op`, `stop`, `ban` 같은 명령어, 플러그인 설치, 월드 되돌리기, 권한과 접속을 정하는 설정 파일 수정 |

## 위험한 명령어 {#dangerous}

목록은 설정의 `commands.dangerous`입니다. 되돌리기 어렵거나 누가 무엇을 할 수 있는지를 바꾸는 명령어가 처음부터 들어 있습니다. `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, 권한 플러그인(`lp`, `luckperms`), WorldEdit, Multiverse, CoreProtect 롤백 등입니다. 전체 목록은 [설정](/docs/config#commands)을 보세요.

`minecraft:op` 같은 네임스페이스 형태도 포함됩니다. `co rollback`처럼 두 단어로 된 항목은 그 명령어의 첫 번째 인수가 같을 때만 해당하므로 `co lookup`은 영향을 받지 않습니다.

## 승인이 필요한 파일 {#sensitive-files}

누가 무엇을 할 수 있는지, 서버에 어떻게 들어오는지를 정하는 파일은 설정 파일이어도 위험한 작업으로 다룹니다. 전체 권한이 아니면 매번 승인을 기다립니다. `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml`, 그리고 LuckPerms, Essentials, GroupManager, Geyser, Floodgate 같은 플러그인의 폴더입니다. 이 파일들을 백업에서 복원할 때도 같습니다.

위험한 명령어 중 `op`, `deop`, `stop`, `execute`, `function`, `sudo`, `lp`, `lpv` 등은 설정 목록에 없어도 반드시 승인을 기다립니다.

## 승인하는 방법 {#approve}

모드에서 승인이 필요한 작업을 AI가 하려고 하면, 실행하지 않고 기다립니다. `craftmcp.approve` 권한이 있는 사람(처음에는 OP)에게 게임 안에서 이렇게 보입니다.

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

답할 수 있는 곳은 세 군데입니다.

- **게임 안**: [Approve] 또는 [Deny]를 클릭합니다.
- **콘솔**: `/craftmcp approve 3` 또는 `/craftmcp deny 3`.
- **대시보드**: 승인 대기에서. 설정 파일을 수정할 때는 바뀌는 줄(차이)도 볼 수 있습니다. 비밀번호 등은 숨긴 채입니다.

`approval.timeout-seconds`(기본 90초) 안에 답이 없으면 실행하지 않습니다. 승인 대기를 Discord나 이메일로 알림 받을 수도 있습니다. [알림](/docs/notifications)을 보세요.

## AI가 절대 할 수 없는 일 {#never}

- 허용한 폴더 밖의 파일을 열거나, 링크를 따라 밖으로 나가는 것.
- 파일 도구로 jar, 월드, CraftMCP 자체 설정을 읽고 쓰는 것. 월드를 읽는 것은 `backup_world`뿐이고, jar는 승인을 거친 `install_plugin`으로만 바뀝니다.
- 비밀 값을 보는 것. 설정 파일의 비밀번호, 토큰, 키, 웹훅은 `<hidden:N>`으로 표시되고, 파일을 쓸 때도 그대로 유지됩니다.

모든 호출은 `plugins/CraftMCP/audit.log`와 [대시보드](/docs/dashboard)의 활동 목록에 기록됩니다.
