const Message = require('../models/Message');
const User = require('../models/User');

exports.sendMessage = async (req, res) => {
  try {
    const { recipient, content, type = 'text' } = req.body;
    if (!(await User.findById(recipient))) return res.status(404).json({ error: 'Recipient not found' });
    const message = new Message({ sender: req.user._id, recipient, content, type });
    await message.save();
    await message.populate('sender', 'username avatar');
    res.status(201).json({ message: 'Message sent', data: message });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const query = {
      $or: [
        { sender: req.user._id, recipient: userId },
        { sender: userId, recipient: req.user._id }
      ]
    };
    if (req.query.before) query.createdAt = { $lt: new Date(req.query.before) };
    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('sender', 'username avatar')
      .populate('recipient', 'username avatar');
    await Message.updateMany({ sender: userId, recipient: req.user._id, isRead: false }, { isRead: true, readAt: new Date() });
    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const count = await Message.countDocuments({ recipient: req.user._id, isRead: false });
    res.json({ unreadCount: count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.sender.toString() !== req.user._id.toString())
      return res.status(403).json({ error: 'Unauthorized' });
    await Message.deleteOne({ _id: req.params.messageId });
    res.json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};