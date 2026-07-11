// chat.js – standalone entry for /chat (reuses the main app instance)
document.addEventListener('DOMContentLoaded', () => {
  if (!window.app) {
    window.app = new MessengerApp();
  } else {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token && user) {
      if (document.getElementById('chatPage').style.display !== 'flex') {
        window.app.loadChatPage();
      }
    } else {
      window.location.href = '/';
    }
  }
});