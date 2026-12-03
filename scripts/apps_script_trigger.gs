// Google Apps Script (script.google.com) 에 붙여 넣을 코드. 이 파일은 사본이다.
// GitHub Actions 예약은 몇 시간씩 늦게 돈다 (게임 수집 09:23 예약이 15:46에, 30분마다 예약한 핫딜이 4~9시간 간격으로,
// 2026-11-05~12). 그래서 실행을 여기서 시각에 맞춰 건다.
// - 게임 할인 수집 (collect.yml): KST 09·19시 10분 전후. 수집 작업 안에서 텔레그램 브리핑까지 이어서 보낸다
// - 핫딜 (hotdeals.yml): KST 09·13·17·21시 하루 4번. 루리웹 핫딜 RSS 는 28개(낮 기준 14시간 남짓)라 4시간 간격이면 놓치지 않는다.
//   루리웹에 부담을 주지 않으려고 30분마다에서 줄였다 (2026-12-03). 뽐뿌 RSS 는 1시간 남짓 분량이라 일부만 잡힌다
//
// 설정 (한 번)
// 1. script.google.com → 새 프로젝트 → 이 코드를 붙여 넣기 (이미 있으면 전체를 이 코드로 바꾸기)
// 2. 프로젝트 설정(톱니바퀴) → 시간대를 '(GMT+09:00) 서울'로
// 3. 프로젝트 설정 → 스크립트 속성 → GITHUB_TOKEN 추가
//    값: GitHub fine-grained 토큰 (저장소 theddack/console-game-deals 만, 권한 Actions: Read and write)
// 4. 위 함수 목록에서 setupTriggers 를 골라 한 번 실행 (구글 권한 허용)
// 실패하면 구글이 실패 알림 메일을 보낸다 (토큰 만료 등). 다시 실행해도 트리거가 겹치지 않는다
var REPO = 'theddack/console-game-deals';
var HOURS = [9, 19]; // KST, 게임 할인 수집 시각 (각 시각 10분 전후 ±15분)
var HOTDEAL_HOURS = [9, 13, 17, 21]; // KST, 핫딜 확인 시각 (각 시각 40분 전후 ±15분, 게임 수집과 겹치지 않게)

function dispatch_(workflow) {
  var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('스크립트 속성 GITHUB_TOKEN이 없습니다');
  var res = UrlFetchApp.fetch(
    'https://api.github.com/repos/' + REPO + '/actions/workflows/' + workflow + '/dispatches',
    {
      method: 'post',
      contentType: 'application/json',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json'
      },
      payload: JSON.stringify({ ref: 'main' }),
      muteHttpExceptions: true
    }
  );
  // 성공은 204. 실패하면 오류를 던져서 구글이 실패 알림 메일을 보내게 한다
  if (res.getResponseCode() !== 204) {
    throw new Error(workflow + ' 실행 요청 실패 ' + res.getResponseCode() + ': ' + res.getContentText());
  }
}

function dispatchCollect() {
  dispatch_('collect.yml');
}

function dispatchHotdeals() {
  dispatch_('hotdeals.yml');
}

function setupTriggers() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    var fn = triggers[i].getHandlerFunction();
    if (fn === 'dispatchCollect' || fn === 'dispatchHotdeals') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  for (var j = 0; j < HOURS.length; j++) {
    ScriptApp.newTrigger('dispatchCollect')
      .timeBased().atHour(HOURS[j]).nearMinute(10).everyDays(1)
      .inTimezone('Asia/Seoul')
      .create();
  }
  for (var k = 0; k < HOTDEAL_HOURS.length; k++) {
    ScriptApp.newTrigger('dispatchHotdeals')
      .timeBased().atHour(HOTDEAL_HOURS[k]).nearMinute(40).everyDays(1)
      .inTimezone('Asia/Seoul')
      .create();
  }
}
