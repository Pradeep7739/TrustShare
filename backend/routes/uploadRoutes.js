const express = require('express');
const router = express.Router();
const { upload } = require('../config/cloudinary');
const { protect } = require('../middleware/authMiddleware');

// Protected upload (for listing images, etc.)
router.post('/', protect, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });
  res.json({ message: 'Image uploaded successfully', url: req.file.path });
});

// Public upload – used during registration (no auth token yet)
router.post('/public', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });
  res.json({ message: 'Image uploaded successfully', url: req.file.path });
});

module.exports = router;
