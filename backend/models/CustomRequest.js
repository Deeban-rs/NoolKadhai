const mongoose = require("mongoose");

const customRequestSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    garmentType: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    fabric: {
      type: String,
      default: "",
      trim: true,
    },

    color: {
      type: String,
      default: "",
      trim: true,
    },

    measurements: {
      bust: {
        type: String,
        default: "",
      },

      waist: {
        type: String,
        default: "",
      },

      hip: {
        type: String,
        default: "",
      },

      shoulder: {
        type: String,
        default: "",
      },

      sleeveLength: {
        type: String,
        default: "",
      },

      blouseLength: {
        type: String,
        default: "",
      },

      other: {
        type: String,
        default: "",
      },
    },

    budget: {
      type: Number,
      min: 0,
      default: null,
    },

    eventDate: {
      type: Date,
      default: null,
    },

    referenceImages: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: [
        "pending",
        "reviewing",
        "accepted",
        "in_progress",
        "completed",
        "rejected",
      ],
      default: "pending",
    },

    adminNotes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "CustomRequest",
  customRequestSchema
);