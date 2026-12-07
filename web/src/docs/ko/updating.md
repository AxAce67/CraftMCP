# 업데이트

## 플러그인 업데이트 {#update}

1. [다운로드 페이지](/download)에서 최신 jar를 받습니다. 변경 내역도 같은 페이지에 있습니다.
2. 서버를 멈춥니다.
3. `plugins/`의 예전 `CraftMCP-Paper-*.jar`를 지우고 새 파일을 넣습니다.
4. 서버를 시작하고 `/craftmcp status`로 확인합니다.

설정, 연결 상태, 백업은 그대로 남으므로 다시 연결할 필요가 없습니다.

> 최신 jar를 가리키는 고정 링크도 있어 스크립트에서 쓰기 좋습니다: `{{origin}}/download/paper`(또는 `/download/velocity`).

## 새 설정 항목 {#settings}

CraftMCP는 `config.yml`을 다시 쓰지 않습니다. 새 버전에서 항목이 늘어나면 직접 추가할 때까지 기본값이 쓰입니다. 늘어난 항목은 변경 내역에 적습니다.

## 업데이트 알기 {#check}

[다운로드 페이지](/download)의 변경 내역과 [GitHub 릴리스](https://github.com/AxAce67/CraftMCP/releases)에 모든 버전이 있습니다. 새 버전 알림을 받으려면 GitHub 저장소를 Watch하세요(Watch → Custom → Releases).
