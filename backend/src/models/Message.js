import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    meetingId: {
      type: String,
      required: [true, 'Message must belong to a meetingId'],
      trim: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Message must have a sender'],
      index: true,
    },
    senderName: {
      type: String,
      required: [true, 'Message must have a sender name'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Message text cannot be empty'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying chronological messages in a meeting
messageSchema.index({ meetingId: 1, timestamp: 1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;

