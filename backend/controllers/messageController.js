const Message = require('../models/Message');

const getMessages = async (req, res, next) => {
  try {
    const messages = await Message.find({ chatId: req.params.chatId }).populate('sender', 'name avatar');
    res.json(messages);
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const { chatId, content } = req.body;

    const message = new Message({
      chatId,
      sender: req.user._id,
      content,
    });

    const savedMessage = await message.save();
    const populatedMessage = await savedMessage.populate('sender', 'name avatar');
    
    res.status(201).json(populatedMessage);
  } catch (error) {
    next(error);
  }
};

module.exports = { getMessages, sendMessage };
