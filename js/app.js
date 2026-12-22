(() => {
  const app = new Framework7({ el: '#app', name: 'Сирень', theme: 'md', routes: [] });
  const $ = (selector) => document.querySelector(selector);
  const root = document.documentElement;
  let remaining = 25 * 60;
  let interval = null;
  let sessions = Number(localStorage.getItem('lilac-sessions') || 0);

  const renderTimer = () => {
    $('#timer').textContent = String(Math.floor(remaining / 60)).padStart(2, '0') + ':' + String(remaining % 60).padStart(2, '0');
  };
  const stopTimer = () => { if (interval) clearInterval(interval); interval = null; $('#timer-start').textContent = 'Продолжить'; };
  const resetTimer = () => { stopTimer(); remaining = 25 * 60; renderTimer(); $('#timer-start').textContent = 'Начать'; $('#timer-caption').textContent = 'Один шаг за раз'; };
  $('#timer-start').addEventListener('click', () => {
    if (interval) { stopTimer(); return; }
    if (remaining <= 0) remaining = 25 * 60;
    $('#timer-start').textContent = 'Пауза';
    $('#timer-caption').textContent = 'Ты справляешься — продолжай';
    interval = setInterval(() => {
      remaining -= 1; renderTimer();
      if (remaining <= 0) {
        stopTimer(); remaining = 0; renderTimer();
        sessions += 1; localStorage.setItem('lilac-sessions', String(sessions));
        $('#sessions-count').textContent = String(sessions);
        $('#timer-caption').textContent = 'Отличная работа! Сделай небольшой перерыв.';
        app.dialog.alert('Фокус-сессия завершена. Отличная работа!', 'Сирень');
        $('#timer-start').textContent = 'Ещё раз';
      }
    }, 1000);
  });
  $('#timer-reset').addEventListener('click', resetTimer);
  const savedNote = localStorage.getItem('lilac-note') || '';
  $('#note').value = savedNote;
  $('#save-note').addEventListener('click', () => {
    localStorage.setItem('lilac-note', $('#note').value);
    $('#save-status').textContent = 'Сохранено';
    app.toast.create({ text: 'Заметка сохранена', closeTimeout: 1800 }).open();
  });
  const setDark = (enabled) => {
    root.classList.toggle('dark', enabled);
    localStorage.setItem('lilac-dark', enabled ? '1' : '0');
    $('#dark-toggle').checked = enabled;
  };
  setDark(localStorage.getItem('lilac-dark') === '1');
  $('#dark-toggle').addEventListener('change', (event) => setDark(event.target.checked));
  $('#theme-toggle').addEventListener('click', (event) => { event.preventDefault(); setDark(!root.classList.contains('dark')); });
  $('#sessions-count').textContent = String(sessions);
  $('#reset-all').addEventListener('click', (event) => {
    event.preventDefault();
    app.dialog.confirm('Удалить заметку и обнулить статистику?', 'Сброс данных', () => {
      localStorage.removeItem('lilac-note'); localStorage.removeItem('lilac-sessions');
      $('#note').value = ''; sessions = 0; $('#sessions-count').textContent = '0';
      app.toast.create({ text: 'Данные сброшены', closeTimeout: 1800 }).open();
    });
  });
  renderTimer();
})();