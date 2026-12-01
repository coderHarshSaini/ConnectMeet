import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    leftAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const meetingSchema = new mongoose.Schema(
  {
    meetingId: {
      type: String,
      required: [true, 'Please provide a meeting ID'],
      unique: true,
      trim: true,
      index: true,
      match: [
        /^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/,
        'Meeting ID must follow the pattern xxx-yyyy-zzz',
      ],
    },
    title: {
      type: String,
      required: [true, 'Please provide a meeting title'],
      trim: true,
      default: 'Untitled Meeting',
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Meeting must have a host'],
      index: true,
    },
    participants: [participantSchema],
    scheduledAt: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: ['scheduled', 'active', 'completed', 'cancelled'],
        message: '{VALUE} is not a valid meeting status',
      },
      default: 'active',
      index: true,
    },
    settings: {
      allowChat: {
        type: Boolean,
        default: true,
      },
      allowScreenShare: {
        type: Boolean,
        default: true,
      },
      isPrivate: {
        type: Boolean,
        default: false,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient user meeting queries
meetingSchema.index({ host: 1, createdAt: -1 });
meetingSchema.index({ status: 1, scheduledAt: 1 });

const Meeting = mongoose.model('Meeting', meetingSchema);

export default Meeting;

