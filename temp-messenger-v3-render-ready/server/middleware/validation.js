exports.validateRegistration = (req, res, next) => {
  const { username, email, password } = req.body;
  const errors = [];
  if (!username || username.length < 3 || username.length > 20) errors.push('Username 3-20 characters');
  if (!email || !/^[^s@]+@[^s@]+.[^s@]+$/.test(email)) errors.push('Valid email required');
  if (!password || password.length < 6) errors.push('Password at least 6 characters');
  if (errors.length) return res.status(400).json({ errors });
  next();
};

exports.validateMessage = (req, res, next) => {
  const { content, recipient } = req.body;
  if (!content || content.trim().length === 0) return res.status(400).json({ error: 'Content required' });
  if (content.length > 1000) return res.status(400).json({ error: 'Message too long' });
  if (!recipient) return res.status(400).json({ error: 'Recipient required' });
  req.body.content = content.trim();
  next();
};