const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

cloudinary.api.ping((error, result) => {
  if (error) {
    console.error('Cloudinary ping error:', error);
  } else {
    console.log('Cloudinary ping success:', result);
  }
});
