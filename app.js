const promptPanel = document.getElementById('promptPanel');
const chatPanel = document.getElementById('chatPanel');
const usernameInput = document.getElementById('usernameInput');
const enterChatButton = document.getElementById('enterChat');
const messagesWrapper = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const sendMessageButton = document.getElementById('sendMessage');

const socket = io(window.location.origin, {
  transports: ['websocket', 'polling'],
});

let currentUsername = '';

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function addMessage({ username, message, created_at }) {
  const messageEl = document.createElement('article');
  messageEl.className = 'message';
  messageEl.innerHTML = `
    <div>
      <strong>${escapeHtml(username)}</strong>
      <time>${escapeHtml(formatTimestamp(created_at))}</time>
    </div>
    <p>${escapeHtml(message)}</p>
  `;
  messagesWrapper.appendChild(messageEl);
  messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
}

enterChatButton.addEventListener('click', () => {
  const username = usernameInput.value.trim();
  if (!username) {
    usernameInput.focus();
    return;
  }
  currentUsername = username.substring(0, 40);
  promptPanel.style.display = 'none';
  chatPanel.style.display = 'grid';
  messageInput.focus();
});

usernameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    enterChatButton.click();
  }
});

sendMessageButton.addEventListener('click', () => {
  const message = messageInput.value.trim();
  if (!message || !currentUsername) return;
  socket.emit('chat message', {
    username: currentUsername,
    message,
  });
  messageInput.value = '';
  messageInput.focus();
});

messageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    sendMessageButton.click();
  }
});

socket.on('chat history', (history) => {
  messagesWrapper.innerHTML = '';
  if (!Array.isArray(history)) return;
  history.forEach(addMessage);
});

socket.on('chat message', (message) => {
  addMessage(message);
});

socket.on('connect_error', (error) => {
  const errorNotice = document.createElement('div');
  errorNotice.textContent = 'Connection failed. Refresh the page to retry.';
  errorNotice.style.color = '#f87171';
  errorNotice.style.marginTop = '12px';
  messagesWrapper.appendChild(errorNotice);
});
