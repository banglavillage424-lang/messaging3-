class MessengerApp {
  constructor() {
    this.currentUser = null;
    this.token = null;
    this.socket = null;
    this.currentChat = null;
    this.onlineUsers = new Map();
    this.messages = [];
    this.init();
  }

  async init() {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      this.token = savedToken;
      this.currentUser = JSON.parse(savedUser);
      this.connectSocket();
      this.loadChatPage();
    } else {
      this.showLoginPage();
    }
    this.setupEventListeners();
  }

  setupEventListeners() {
    document.getElementById('loginForm')?.addEventListener('submit', (e) => { e.preventDefault(); this.handleLogin(); });
    document.getElementById('registerForm')?.addEventListener('submit', (e) => { e.preventDefault(); this.handleRegister(); });
    document.getElementById('sendButton')?.addEventListener('click', () => this.sendMessage());
    document.getElementById('messageInput')?.addEventListener('keypress', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.sendMessage(); } });
    document.getElementById('logoutButton')?.addEventListener('click', () => this.logout());
  }

  showLoginPage() {
    document.getElementById('loginPage').style.display = 'block';
    document.getElementById('registerPage').style.display = 'none';
    document.getElementById('chatPage').style.display = 'none';
  }

  showRegisterPage() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('registerPage').style.display = 'block';
    document.getElementById('chatPage').style.display = 'none';
  }

  loadChatPage() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('registerPage').style.display = 'none';
    document.getElementById('chatPage').style.display = 'flex';
    this.fetchOnlineUsers();
  }

  async handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        this.token = data.token;
        this.currentUser = data.user;
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        this.connectSocket();
        this.loadChatPage();
      } else alert(data.error || 'Login failed');
    } catch (e) { alert('Login error'); }
  }

  async handleRegister() {
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirm = document.getElementById('registerConfirmPassword').value;
    if (password !== confirm) return alert('Passwords do not match');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
      });
      const data = await res.json();
      if (res.ok) {
        this.token = data.token;
        this.currentUser = data.user;
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        this.connectSocket();
        this.loadChatPage();
      } else alert(data.error || 'Registration failed');
    } catch (e) { alert('Registration error'); }
  }

  connectSocket() {
    this.socket = io({ query: { token: this.token } });
    this.socket.on('connect', () => {
      this.socket.emit('authenticate', { userId: this.currentUser.id, token: this.token });
    });
    this.socket.on('online_users', (users) => this.updateOnlineUsers(users));
    this.socket.on('user_online', (user) => this.addOnlineUser(user));
    this.socket.on('user_offline', (userId) => this.removeOnlineUser(userId));
    this.socket.on('new_message', (msg) => this.handleNewMessage(msg));
    this.socket.on('user_typing', (data) => this.handleTypingIndicator(data));
  }

  async fetchOnlineUsers() {
    try {
      const res = await fetch('/api/users/online', { headers: { 'Authorization': `Bearer ${this.token}` } });
      if (res.ok) this.updateOnlineUsers(await res.json());
    } catch(e) {}
  }

  updateOnlineUsers(users) {
    this.onlineUsers.clear();
    users.forEach(u => this.onlineUsers.set(u._id, u));
    this.renderUserList();
  }

  addOnlineUser(user) { this.onlineUsers.set(user._id, user); this.renderUserList(); }
  removeOnlineUser(userId) { this.onlineUsers.delete(userId); this.renderUserList(); if (this.currentChat === userId) this.showSystemMessage('User went offline'); }

  renderUserList() {
    const list = document.getElementById('userList');
    list.innerHTML = '';
    this.onlineUsers.forEach((user, id) => {
      const el = document.createElement('div');
      el.className = `user-item${this.currentChat === id ? ' active' : ''}`;
      el.innerHTML = `<div class="user-avatar">${user.avatar || user.username[0].toUpperCase()}</div><div class="user-info"><div class="user-name">${user.username}</div><div class="user-status">Online</div></div>`;
      el.onclick = () => this.selectUser(id);
      list.appendChild(el);
    });
  }

  selectUser(userId) {
    this.currentChat = userId;
    this.messages = [];
    document.getElementById('messagesContainer').innerHTML = '';
    document.getElementById('chatHeader').textContent = this.onlineUsers.get(userId)?.username || 'User';
    this.loadMessages(userId);
    this.renderUserList();
  }

  async loadMessages(userId) {
    try {
      const res = await fetch(`/api/messages/${userId}`, { headers: { 'Authorization': `Bearer ${this.token}` } });
      if (res.ok) {
        const msgs = await res.json();
        this.messages = msgs;
        msgs.forEach(m => this.renderMessage(m));
        Utils.scrollToBottom(document.getElementById('messagesContainer'));
      }
    } catch(e) {}
  }

  renderMessage(msg) {
    const container = document.getElementById('messagesContainer');
    const div = document.createElement('div');
    const isOwn = msg.sender._id === this.currentUser.id;
    div.className = `message ${isOwn ? 'own' : 'other'}`;
    div.innerHTML = `<div class="message-content">${!isOwn ? `<div class="message-sender">${msg.sender.username}</div>` : ''}<div class="message-text">${Utils.escapeHtml(msg.content)}</div><div class="message-time">${Utils.formatTime(msg.createdAt)}</div></div>`;
    container.appendChild(div);
    Utils.scrollToBottom(container);
  }

  handleNewMessage(msg) {
    if (msg.sender._id === this.currentChat || msg.recipient === this.currentChat) {
      this.messages.push(msg);
      this.renderMessage(msg);
    }
    if (msg.sender._id !== this.currentUser.id) Utils.playNotificationSound();
  }

  async sendMessage() {
    const input = document.getElementById('messageInput');
    const content = input.value.trim();
    if (!content || !this.currentChat) return;
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.token}` },
        body: JSON.stringify({ recipient: this.currentChat, content })
      });
      if (res.ok) { input.value = ''; input.focus(); } else alert((await res.json()).error || 'Failed');
    } catch(e) { alert('Send error'); }
  }

  handleTypingIndicator(data) {
    const indicator = document.getElementById('typingIndicator');
    if (data.isTyping && data.userId === this.currentChat) {
      indicator.textContent = `${data.username} is typing...`;
      indicator.style.display = 'block';
      clearTimeout(this.typingTimeout);
      this.typingTimeout = setTimeout(() => indicator.style.display = 'none', 3000);
    } else indicator.style.display = 'none';
  }

  showSystemMessage(text) {
    const container = document.getElementById('messagesContainer');
    const div = document.createElement('div');
    div.className = 'system-message';
    div.textContent = text;
    container.appendChild(div);
    Utils.scrollToBottom(container);
  }

  async logout() {
    try { await fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': `Bearer ${this.token}` } }); } catch(e) {}
    localStorage.removeItem('token'); localStorage.removeItem('user');
    if (this.socket) this.socket.disconnect();
    this.currentUser = null; this.token = null;
    this.showLoginPage();
  }
}

document.addEventListener('DOMContentLoaded', () => { window.app = new MessengerApp(); });