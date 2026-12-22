(function () {
  'use strict';

  if (typeof Framework7 === 'undefined') {
    var fail = document.createElement('p');
    fail.className = 'boot-error';
    fail.textContent = 'Не удалось загрузить Framework7. Проверьте подключение к интернету и обновите страницу.';
    document.getElementById('app').replaceChildren(fail);
    return;
  }

  // --- Хранилище этого браузера (в приватном режиме может быть недоступно) ---
  var store = {
    get: function (key) { try { return localStorage.getItem('siren.' + key); } catch (e) { return null; } },
    set: function (key, value) { try { localStorage.setItem('siren.' + key, value); } catch (e) {} },
    remove: function (key) { try { localStorage.removeItem('siren.' + key); } catch (e) {} }
  };
  var note = store.get('note') || '';
  var savedTheme = store.get('theme');

  // --- Маршруты ---
  function page(id) { return document.getElementById('page-' + id).innerHTML.trim(); }
  var fade = { transition: 'f7-fade' };
  var TITLES = { home: 'Сирень', profile: 'Профиль — Сирень', settings: 'Настройки — Сирень', missing: 'Страница не найдена — Сирень' };

  var app = new Framework7({
    el: '#app',
    name: 'Сирень',
    theme: 'md',
    colors: { primary: '#6750a4' },
    darkMode: savedTheme ? savedTheme === 'dark' : 'auto',
    dialog: { buttonOk: 'Готово', buttonCancel: 'Отмена' },
    routes: [
      { name: 'home', path: '/', content: page('home'), options: fade },
      { name: 'profile', path: '/profile/', content: page('profile'), options: fade },
      { name: 'settings', path: '/settings/', content: page('settings'), options: fade },
      { name: 'missing', path: '(.*)', content: page('missing'), options: fade }
    ],
    on: {
      pageInit: function () { render(); },
      pageBeforeIn: function (p) { showTab(p.name); },
      darkModeChange: function () { renderTheme(); },
      dialogOpen: openDialogA11y,
      dialogClosed: closeDialogA11y
    }
  });

  function showTab(name) {
    document.title = TITLES[name] || TITLES.home;
    document.querySelectorAll('.tab').forEach(function (tab) {
      if (tab.dataset.tab === name) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
  }

  // --- Отрисовка состояния ---
  function each(name, fn) { document.querySelectorAll('[data-bind="' + name + '"]').forEach(fn); }
  function text(name, value) { each(name, function (el) { el.textContent = value; }); }

  function greeting(hour) {
    if (hour < 5) return 'Доброй ночи';
    if (hour < 12) return 'Доброе утро';
    if (hour < 18) return 'Добрый день';
    return 'Добрый вечер';
  }

  function render() {
    var now = new Date();
    var date = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
    text('date', date.charAt(0).toUpperCase() + date.slice(1));
    text('greeting', greeting(now.getHours()));
    text('note', note || 'Запишите мысль, чтобы не забыть');
    renderFocus();
    renderTheme();
  }

  // --- Тема ---
  function isDark() { return document.documentElement.classList.contains('dark'); }

  function renderTheme() {
    var dark = isDark();
    document.querySelectorAll('[data-action="dark-switch"]').forEach(function (el) { el.checked = dark; });
    document.querySelectorAll('[data-action="toggle-theme"]').forEach(function (el) {
      el.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
    });
    text('theme-hint', savedTheme ? (dark ? 'Включена' : 'Выключена') : 'Сейчас как в системе');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#0f0d12' : '#fdf7ff';
  }

  function setTheme(dark) {
    savedTheme = dark ? 'dark' : 'light';
    store.set('theme', savedTheme);
    app.setDarkMode(dark);
    renderTheme();
  }

  // --- Таймер фокуса: считаем от времени окончания, чтобы фоновая вкладка не отставала ---
  var FOCUS_MS = 25 * 60 * 1000;
  var focusEnd = 0;
  var focusTick = null;

  function renderFocus() {
    var left = focusEnd ? Math.max(0, focusEnd - Date.now()) : FOCUS_MS;
    var sec = Math.ceil(left / 1000);
    text('focus-time', String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'));
    text('focus-hint', focusEnd ? 'Идёт отсчёт' : '25 минут на одно дело');
    each('focus-bar', function (el) { el.style.transform = 'translateX(-' + (left / FOCUS_MS) * 100 + '%)'; });
    document.querySelectorAll('[data-action="focus"]').forEach(function (el) { el.textContent = focusEnd ? 'Остановить' : 'Начать'; });
  }

  function stopFocus() {
    clearInterval(focusTick);
    focusEnd = 0;
    renderFocus();
  }

  function toggleFocus() {
    if (focusEnd) { stopFocus(); return; }
    focusEnd = Date.now() + FOCUS_MS;
    focusTick = setInterval(function () {
      if (Date.now() < focusEnd) { renderFocus(); return; }
      stopFocus();
      app.dialog.alert('25 минут прошли. Сделайте небольшой перерыв.', 'Время вышло');
    }, 500);
    renderFocus();
  }

  // --- Действия ---
  function toast(message) {
    app.toast.create({ text: message, closeTimeout: 2800, destroyOnClose: true }).open();
  }

  function editNote() {
    var dialog = app.dialog.prompt('Текст останется только в этом браузере.', 'Заметка', function (value) {
      note = value.trim();
      if (note) store.set('note', note); else store.remove('note');
      render();
      toast(note ? 'Заметка сохранена' : 'Заметка удалена');
    });
    var input = dialog.el.querySelector('input');
    input.value = note;
    input.maxLength = 140;
    input.setAttribute('aria-label', 'Текст заметки');
  }

  function share() {
    var url = location.origin + '/';
    if (navigator.share) {
      navigator.share({ title: 'Сирень', url: url }).catch(function (e) {
        if (e.name !== 'AbortError') copy(url);
      });
    } else copy(url);
  }

  function copy(url) {
    var done = navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject();
    done.then(function () { toast('Ссылка скопирована'); }, function () { app.dialog.alert(url, 'Скопируйте ссылку'); });
  }

  function reset() {
    app.dialog.confirm('Заметка удалится, а тема снова будет как в системе.', 'Сбросить данные?', function () {
      note = '';
      savedTheme = null;
      store.remove('note');
      store.remove('theme');
      app.setDarkMode('auto');
      render();
      toast('Данные сброшены');
    });
  }

  var actions = {
    'toggle-theme': function () { setTheme(!isDark()); },
    welcome: function () {
      app.dialog.alert('Запустите таймер фокуса, оставьте заметку или отправьте ссылку другу. Тёмная тема включается вверху экрана и в настройках.', 'Добро пожаловать');
    },
    lucky: function (el) {
      el.classList.add('found');
      toast('Пять лепестков! Загадайте желание');
    },
    focus: toggleFocus,
    note: editNote,
    share: share,
    reset: reset,
    about: function () {
      app.dialog.alert('Сирень 1.0.0. Демонстрационное приложение на Framework7 9.4.0 с темой Material Design. Работает без сервера и регистрации.', 'О приложении');
    }
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) actions[el.dataset.action](el);
  });
  document.addEventListener('change', function (e) {
    if (e.target.dataset.action === 'dark-switch') setTheme(e.target.checked);
  });

  // --- Доступность диалогов: роль, фокус внутри окна и возврат фокуса ---
  var returnFocus = null;

  function openDialogA11y(dialog) {
    var el = dialog.el;
    var title = el.querySelector('.dialog-title');
    returnFocus = document.activeElement;
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-modal', 'true');
    if (title) el.setAttribute('aria-label', title.textContent);
    var buttons = el.querySelectorAll('.dialog-button');
    buttons.forEach(function (b) { b.setAttribute('role', 'button'); b.tabIndex = 0; });
    var target = el.querySelector('input') || buttons[buttons.length - 1];
    setTimeout(function () { if (target) target.focus(); }, 50);
  }

  function closeDialogA11y() {
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  document.addEventListener('keydown', function (e) {
    var dialog = document.querySelector('.dialog.modal-in');
    if (!dialog) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('dialog-button')) {
      e.preventDefault();
      e.stopPropagation();
      e.target.click();
    } else if (e.key === 'Tab') {
      var items = Array.from(dialog.querySelectorAll('input, .dialog-button'));
      var next = items.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
      e.preventDefault();
      items[(next + items.length) % items.length].focus();
    }
  }, true);

  // Экран создаётся последним, когда всё состояние выше уже готово.
  app.views.create('.view-main', {
    url: '/',
    browserHistory: true,
    browserHistorySeparator: '',
    animate: !matchMedia('(prefers-reduced-motion: reduce)').matches
  });
})();
