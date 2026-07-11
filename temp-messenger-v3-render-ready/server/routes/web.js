const express = require('express');
const router = express.Router();
const path = require('path');

router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../../public/index.html'));
});

router.get('/chat', (req, res) => {
  res.sendFile(path.join(__dirname, '../../public/chat.html'));
});

module.exports = router;