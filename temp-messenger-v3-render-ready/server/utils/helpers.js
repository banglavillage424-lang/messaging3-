// Server-side helpers
exports.sanitizeMessage = (text) => text.replace(/[<>]/g, '');
exports.generateAvatarColor = (username) => {
  let hash = 0;
  for (let i = 0; i < username.length; i++) hash = username.charCodeAt(i) + ((hash << 5) - hash);
  return `hsl(${hash % 360}, 70%, 50%)`;
};
exports.formatMessageTime = (timestamp) => {
  const diff = Date.now() - new Date(timestamp);
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(timestamp).toLocaleDateString();
};
exports.isMessageValid = (content) => content && content.trim().length > 0 && content.length <= 1000;