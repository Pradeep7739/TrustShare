const express = require('express');
const router = express.Router();
const { getItems, getItemById, createItem, suggestPrice, getRecommendations, updateItem, deleteItem } = require('../controllers/itemController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(getItems).post(protect, createItem);
router.route('/recommendations').get(protect, getRecommendations);
router.route('/suggest-price').post(protect, suggestPrice);
router.route('/:id').get(getItemById).put(protect, updateItem).delete(protect, deleteItem);

module.exports = router;
