const mongoose = require('mongoose');

const descriptionHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  imagePath: {
    type: String
  },
  description: {
    type: String,
    required: true
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1
  },
  objects: [{
    name: String,
    score: Number
  }],
  tags: [{
    description: String,
    score: Number
  }]
}, {
  timestamps: true
});

const DescriptionHistory = mongoose.model('DescriptionHistory', descriptionHistorySchema);
module.exports = DescriptionHistory;