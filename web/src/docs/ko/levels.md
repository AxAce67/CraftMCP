# 권한과 승인

AI가 각 서버에서 무엇을 할 수 있는지는 여러분이 정합니다. AI가 직접 바꿀 수는 없습니다.

## 네 가지 단계 {#levels}

| 단계 | AI가 할 수 있는 일 |
|---|---|
| `read` | 상태, 로그, 플레이어, 플러그인, 설정 파일 보기 |
| `modify` | 설정 파일 편집(먼저 백업), 백업에서 복원, 월드 백업 |
| `command` | 콘솔 명령어 실행과 예약 |
| `dangerous` | `op`, `stop`, `ban` 같은 명령어, 플러그인 설치, 권한과 접근을 정하는 설정 파일 수정. 항상 승인을 기다립니다 |

`plugins/CraftMCP/config.yml`의 `allowed-levels`로 정합니다.

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

그다음 `/craftmcp reload`를 실행합니다. 기본값은 `[read, modify]`입니다.

> 위험한 명령어를 쓰려면 `command`도 필요합니다. 위험한 명령어도 콘솔 명령어이기 때문입니다.

## 위험한 명령어 {#dangerous}

목록은 설정의 `commands.dangerous`입니다. 되돌리기 어렵거나 누가 무엇을 할 수 있는지를 바꾸는 명령어가 처음부터 들어 있습니다. `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, 권한 플러그인(`lp`, `luckperms`), WorldEdit, Multiverse, CoreProtect 롤백 등입니다. 전체 목록은 [설정](/docs/config#commands)을 보세요.

`minecraft:op` 같은 네임스페이스 형태도 포함됩니다. `co rollback`처럼 두 단어로 된 항목은 그 명령어의 첫 번째 인수가 같을 때만 해당하므로 `co lookup`은 영향을 받지 않습니다.

## 승인이 필요한 파일 {#sensitive-files}

누가 무엇을 할 수 있는지, 서버에 어떻게 접속하는지를 정하는 파일은 `modify`만으로는 수정할 수 없습니다. `dangerous`를 허용해야 하고, 매번 승인을 기다립니다. `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml`, 그리고 LuckPerms, Essentials, GroupManager, Geyser, Floodgate 같은 플러그인의 폴더입니다. 이 파일들을 백업에서 복원할 때도 같습니다.

위험한 명령어 중 `op`, `deop`, `stop`, `execute`, `function`, `sudo`, `lp`, `lpv` 등은 설정 목록에 없어도 반드시 승인을 기다립니다.

## 승인하는 방법 {#approve}

AI가 위험한 작업을 하려고 하면 실행하지 않고 기다립니다. `craftmcp.approve` 권한이 있는 사람(기본은 OP)에게 게임 안에 이렇게 표시됩니다.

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
