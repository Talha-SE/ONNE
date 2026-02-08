import mongoose from 'mongoose';

const pollSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  channelId: {
    type: String,
    required: true,
  },
  question: {
    type: String,
    required: true,
  },
  options: [{
    text: { type: String, required: true },
    votes: { type: Number, default: 0 },
    answerId: { type: Number } // Discord Poll Answer ID
  }],
  voters: [{
    userId: String,
    optionIndex: Number
  }],
  allowMultiple: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active',
  },
  endsAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  authorId: String,
  messageId: String, // Discord message ID for the poll
});

export const Poll = mongoose.model('Poll', pollSchema);
