(() => {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const button = document.getElementById('btn-install-app');
  const hint = document.getElementById('install-hint');
  let promptEvent = null;

  const hideButton = () => {
    if (button) button.hidden = true;
  };

  const showButton = () => {
    if (button) button.hidden = false;
  };

  const hideHint = () => {
    if (hint) hint.hidden = true;
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    promptEvent = event;
    if (!standalone) showButton();
  });

  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    hideButton();
    hideHint();
  });

  if (button) {
    button.addEventListener('click', async () => {
      if (promptEvent) {
        promptEvent.prompt();
        const choice = await promptEvent.userChoice.catch(() => ({ outcome: 'dismissed' }));
        if (choice.outcome === 'accepted') hideButton();
        promptEvent = null;
        return;
      }
      if (isIos) {
        if (hint) hint.hidden = false;
        else window.alert('En iPhone: toca Compartir y luego "Añadir a pantalla de inicio".');
        return;
      }
      if (hint) hint.hidden = false;
      else window.alert('Abre el menú del navegador y elige "Instalar app" o "Añadir a pantalla de inicio".');
    });
  }

  if (standalone) hideButton();

  const close = document.getElementById('install-hint-close');
  if (close) close.addEventListener('click', hideHint);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    });
  }
})();
