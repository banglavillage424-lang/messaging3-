const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { validateRegistration, validateMessage } = require('../middleware/validation');
const userController = require('../controllers/userController');
const messageController = require('../controllers/messageController');

router.post('/auth/register', validateRegistration, userController.register);
router.post('/auth/login', userController.login);
router.post('/auth/logout', authenticate, userController.logout);
router.get('/users/online', authenticate, userController.getOnlineUsers);

router.post('/messages', authenticate, validateMessage, messageController.sendMessage);
router.get('/messages/:userId', authenticate, messageController.getMessages);
router.get('/messages/unread/count', authenticate, messageController.getUnreadCount);
router.delete('/messages/:messageId', authenticate, messageController.deleteMessage);

module.exports = router;