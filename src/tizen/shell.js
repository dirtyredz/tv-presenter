(function () {
  var body = document.body;
  var origin = body.getAttribute('data-origin');
  var timeoutMs = Number(body.getAttribute('data-timeout')) || 3000;
  var statusEl = document.getElementById('status');
  var errorEl = document.getElementById('error');
  var busy = false;

  // no-cors: any HTTP response resolves (opaque); only a network failure or timeout rejects.
  function probe() {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('timeout')); }, timeoutMs);
      fetch(origin + '/', { mode: 'no-cors', cache: 'no-store' }).then(function () {
        clearTimeout(timer);
        resolve();
      }, function (e) {
        clearTimeout(timer);
        reject(e);
      });
    });
  }

  function attempt() {
    if (busy) return;
    busy = true;
    errorEl.hidden = true;
    statusEl.hidden = false;
    probe().then(function () {
      location.replace(origin + '/');
    }, function () {
      busy = false;
      statusEl.hidden = true;
      errorEl.hidden = false;
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.keyCode === 13 && !errorEl.hidden) attempt();
  });
  attempt();
})();
