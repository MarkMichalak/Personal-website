const gallery = document.querySelector('#gallery');
const controls = document.querySelector('.controls');
const [previous, next] = controls.querySelectorAll('button');
const project = document.querySelector('#project');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelector('#year').textContent = new Date().getFullYear();

// Snap to a full card at any breakpoint. Wrap at the ends of the row.
function moveGallery(direction) {
  const step = gallery.children[1].offsetLeft - gallery.children[0].offsetLeft;
  const end = gallery.scrollWidth - gallery.clientWidth;
  let left = gallery.scrollLeft + direction * step;
  if (left > end + 2) left = 0;
  if (left < -2) left = end;
  gallery.scrollTo({ left, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
}

previous.addEventListener('click', () => moveGallery(-1));
next.addEventListener('click', () => moveGallery(1));
// Without JavaScript the full gallery and all project notes remain in the page.
const views = document.querySelector('.views');
const cards = [...gallery.children];
const groupCards = cards.filter(card => card.classList.contains('group-work'));
views.querySelector('[data-view="all"] span').textContent = cards.length;
views.querySelector('[data-view="group"] span').textContent = groupCards.length;

function showProjects(view) {
  const carousel = view === 'carousel';
  controls.hidden = !carousel;
  gallery.classList.toggle('carousel', carousel);
  for (const button of views.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  for (const card of cards) card.hidden = view === 'group' && !groupCards.includes(card);
  gallery.scrollLeft = 0;
}

for (const button of views.querySelectorAll('button')) {
  button.addEventListener('click', () => showProjects(button.dataset.view));
}
showProjects('carousel');
views.hidden = false;

// The full text stays inline when JavaScript or native dialogs are unavailable.
if (project.showModal) {
  gallery.classList.add('enhanced');
  for (const article of gallery.querySelectorAll('article')) {
    const heading = article.querySelector('h3');
    const detail = article.querySelector('.detail');
    const trigger = document.createElement('button');
    const title = document.createElement('h2');
    title.id = 'project-name';
    title.textContent = heading.textContent;
    trigger.textContent = title.textContent;
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.append(document.querySelector('#expand-icon').content.cloneNode(true));
    heading.replaceChildren(trigger);
    detail.remove();
    trigger.addEventListener('click', () => {
      project.querySelector('.project-content').replaceChildren(
        article.querySelector('img').cloneNode(),
        article.querySelector('.kind').cloneNode(true), title,
        article.querySelector('p').cloneNode(true), detail
      );
      project.showModal();
      project.scrollTop = 0;
    });
  }
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

// Only contact the external chat provider after the visitor opens chat.
const assistant = document.querySelector('#assistant');
const chatButton = document.querySelector('#chat-button');
const chatRoot = document.querySelector('#n8n-chat');
const chatAssets = 'https://cdn.jsdelivr.net/npm/@n8n/chat/dist/';
let chatStarted = false;

function loadChatStyles() {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = chatAssets + 'style.css';
    link.onload = resolve;
    link.onerror = () => { link.remove(); reject(new Error('Chat styles unavailable')); };
    document.head.append(link);
  });
}

chatButton.hidden = !assistant.showModal;
chatButton.addEventListener('click', async () => {
  assistant.showModal();
  if (chatStarted) return;
  chatStarted = true;
  const status = chatRoot.querySelector('p');
  status.textContent = 'Connecting to chat…';
  try {
    const [{ createChat }] = await Promise.all([
      import(chatAssets + 'chat.bundle.es.js'), loadChatStyles()
    ]);
    createChat({
      webhookUrl: 'https://mbm89.app.n8n.cloud/webhook/360d7f28-4873-4214-909e-a4ca3e7cadde/chat',
      target: '#n8n-chat',
      mode: 'fullscreen',
      loadPreviousSession: true,
      showWelcomeScreen: false,
      initialMessages: ['Hi, I’m Ken, Mark’s assistant. What would you like to know?'],
      i18n: {
        en: {
          title: 'Chat with Ken',
          subtitle: 'Mark’s virtual assistant',
          footer: '',
          getStarted: 'New conversation',
          inputPlaceholder: 'Type your question…'
        }
      }
    });
  } catch {
    status.textContent = 'Chat is unavailable. Try again later or email Mark below.';
    chatRoot.replaceChildren(status);
    chatStarted = false;
  }
});
