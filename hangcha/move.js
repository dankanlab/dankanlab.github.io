/* 승훈스 진행사항이 새 주소로 옮겨 감. 이 브라우저에만 저장된 자료(로그인 없이 쓰던 것)가 있으면 주소 뒤에 실어 같이 보냄.
 * 주소 뒤 # 부분은 서버로 가지 않음. 구글 로그인으로 쓰던 자료는 드라이브에 있어서 새 주소에서 로그인하면 그대로 보임 */
(function () {
  var NEW = 'https://hangcha-board.github.io/', go = NEW;
  try {
    var raw = localStorage.getItem('hc_doc:local'), d = raw && JSON.parse(raw);
    var has = d && ((d.cases || []).some(function (c) { return !c.del; }) || (d.items || []).some(function (x) { return !x.del; }));
    if (has) go = NEW + '#hcmove=' + encodeURIComponent(raw);
  } catch (e) {}
  var a = document.getElementById('go'); if (a) a.href = NEW;
  try { if (navigator.serviceWorker) navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { if (/\/hangcha\/$/.test(r.scope)) r.unregister(); }); }); } catch (e) {}
  setTimeout(function () { location.replace(go); }, 400);
})();
