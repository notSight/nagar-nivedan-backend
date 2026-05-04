import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true },
    locality: { type: String, trim: true },
    city: { type: String, trim: true },
    ward: { type: String, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, trim: true },
    category: {
      type: String,
      enum: [
        "garbage_sanitation",
        "water_supply",
        "streetlight",
        "road_damage",
        "drainage",
        "public_health",
        "building_permits",
        "other",
      ],
      required: true,
    },
    description: { type: String, required: true },

    // location: structured address + geo coordinates [lng, lat]
    location: {
      address: { type: addressSchema, default: {} },
      coordinates: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], default: undefined }, // [lng, lat]
      },
    },

    photos: [{ type: String }], // store URLs or paths

    hideIdentity: { type: Boolean, default: false },

    // priority will be set by ML later. Default 'normal'
    priority: {
      type: String,
      enum: ["Low", "Normal", "High", "Critical"],
      default: "Normal",
    },

    mlScore: { type: Number, default: null }, // optional ML confidence/score

    status: {
      type: String,
      enum: ["registered", "triaged", "assigned", "in_progress", "resolved", "rejected"],
      default: "registered",
    },

    assignedDepartment: {
      type: String,
      trim: true,
      default: null,
    },

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  {
    timestamps: true,
  }
);

// 2dsphere index for geo queries
complaintSchema.index({ "location.coordinates": "2dsphere" });

const Complaint = mongoose.model("Complaint", complaintSchema);

export default Complaint;