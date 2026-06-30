const Item = require('../models/Item');

const getItems = async (req, res, next) => {
  try {
    const filter = { isAvailable: true }; // Only show available items by default
    
    // 1. Text Search
    if (req.query.q) filter.title = { $regex: req.query.q, $options: 'i' };

    // 2. Category Filter
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;

    // 3. User Specific (Own Listings)
    if (req.query.ownerId) {
      filter.ownerId = req.query.ownerId;
      delete filter.isAvailable; // owners see all their own items
    }

    // 4. Geospatial Search (10 km radius default)
    if (req.query.lat && req.query.lng) {
      const lat    = parseFloat(req.query.lat);
      const lng    = parseFloat(req.query.lng);
      const radius = parseFloat(req.query.radius) || 10; // km

      filter.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      };
    }
    
    const items = await Item.find(filter).populate('ownerId', 'name avatar trustScore verificationLevel');
    res.json(items);
  } catch (error) {
    next(error);
  }
};

const getItemById = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate('ownerId', 'name avatar trustScore verificationLevel hover');
    if (item) {
      res.json(item);
    } else {
      res.status(404);
      throw new Error('Item not found');
    }
  } catch (error) {
    next(error);
  }
};

const createItem = async (req, res, next) => {
  try {
    const { title, description, category, pricePerDay, depositAmount, images, location, pickupAddress } = req.body;
    
    const item = new Item({
      ownerId: req.user._id,
      title,
      description,
      category,
      pricePerDay,
      depositAmount,
      images,
      location: location || { type: 'Point', coordinates: [0, 0] },
      pickupAddress,
    });

    const createdItem = await item.save();
    res.status(201).json(createdItem);
  } catch (error) {
    next(error);
  }
};

const suggestPrice = async (req, res, next) => {
  try {
    const { category, title } = req.body;
    
    // Very basic Mock Logic: Real AI would use ML model or query similar items in DB
    let basePrice = 10;
    if (category === 'Electronics') basePrice = 25;
    else if (category === 'Furniture') basePrice = 15;
    else if (category === 'Books') basePrice = 2;
    else if (category === 'Vehicles') basePrice = 50;
    
    if (title && (title.toLowerCase().includes('macbook') || title.toLowerCase().includes('pro'))) {
      basePrice += 40;
    }

    res.json({ suggestedPrice: basePrice });
  } catch (error) {
    next(error);
  }
};

const getRecommendations = async (req, res, next) => {
  try {
    // Mock advanced AI recommendation Engine
    const items = await Item.aggregate([{ $sample: { size: 3 } }]);
    await Item.populate(items, { path: 'ownerId', select: 'name avatar trustScore verificationLevel' });
    res.json(items);
  } catch (error) {
    next(error);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) { res.status(404); throw new Error('Item not found'); }
    if (item.ownerId.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised – you do not own this item');
    }
    const { title, description, category, pricePerDay, depositAmount } = req.body;
    if (title)        item.title = title;
    if (description)  item.description = description;
    if (category)     item.category = category;
    if (pricePerDay)  item.pricePerDay = pricePerDay;
    if (depositAmount !== undefined) item.depositAmount = depositAmount;
    const updated = await item.save();
    res.json(updated);
  } catch (err) { next(err); }
};

const deleteItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) { res.status(404); throw new Error('Item not found'); }
    if (item.ownerId.toString() !== req.user._id.toString()) {
      res.status(403); throw new Error('Not authorised – you do not own this item');
    }
    await item.deleteOne();
    res.json({ message: 'Item deleted successfully' });
  } catch (err) { next(err); }
};

module.exports = { getItems, getItemById, createItem, suggestPrice, getRecommendations, updateItem, deleteItem };
