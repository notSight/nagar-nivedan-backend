import Complaint from "../models/complant.model.js";
import {
  addActiveComplaint,
  removeActiveComplaint,
} from "../../auth/controllers/auth.controller.js";
import { uploadBufferToCloudinary } from "../../middleware/upload.middleware.js";
import { transformComplaint } from "../../utils/transformer.js";
import { createAlert } from "../../alerts/controllers/alerts.controller.js";

/**
 * @name registerComplaint
 * @description Creates a new complaint linked to the authenticated user. Adds the complaint id to the user's activeComplaints list.
 * @route POST /api/complaints
 * @access protected (authenticated users)
 * @body { title, category, description, location, photos, hideIdentity }
 */
import axios from "axios";

export const registerComplaint = async (req, res) => {
  try {
    const { title, category, description, location, hideIdentity } = req.body;

    if (!category || !description) {
      return res.status(400).json({
        success: false,
        message: "Category and description are required",
      });
    }

    /*
      Call Python ML API
    */
    let mlPrediction = {
      urgency: "Low",
      priorityScore: 0,
    };

    try {
      const mlServiceUrl = process.env.ML_SERVICE_URL || "http://127.0.0.1:5001";
      const mlResponse = await axios.post(`${mlServiceUrl}/predict`, {
        category,
        complaint: description,
      });

      mlPrediction = mlResponse.data;
    } catch (mlError) {
      console.error("ML service error:", mlError.message);
      // optional fallback
    }

    /*
      Upload photos
    */
    let photoUrls = [];

    if (req.files && req.files.length) {
      for (const file of req.files) {
        try {
          const result = await uploadBufferToCloudinary(
            file.buffer,
            "complaints",
          );

          if (result?.secure_url) {
            photoUrls.push(result.secure_url);
          }
        } catch (err) {
          console.error("Cloudinary upload failed:", err);
        }
      }
    }

    /*
      Save complaint with ML fields
    */
    const complaint = new Complaint({
      userId: req.user._id,
      title,
      category,
      description,
      location,
      photos: photoUrls,
      hideIdentity: !!hideIdentity,

      // ML generated fields
      priority: mlPrediction.urgency,
      mlScore: mlPrediction.priorityScore,
    });

    await complaint.save();

    addActiveComplaint(req.user._id, complaint._id);

    res.status(201).json({
      success: true,
      message: "Complaint registered",
      data: complaint,
    });
  } catch (err) {
    console.error("registerComplaint error:", err);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * @name getUserComplaints
 * @description Returns a list of complaints filed by the authenticated user.
 * @route GET /api/complaints/me
 * @access protected (authenticated users)
 */
export const getUserComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });
    const data = complaints.map(transformComplaint);
    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error("getUserComplaints error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * @name adminListComplaints
 * @description List complaints with filters/pagination for admin/officers
 * @route GET /api/complaints
 * @access protected (admin/officer)
 * @query page, limit, status, priority, category, search
 */
export const adminListComplaints = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      priority,
      category,
      search,
    } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (search)
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];

    const [total, complaints] = await Promise.all([
      Complaint.countDocuments(filter),
      Complaint.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate("assignedTo", "username email"),
    ]);

    const data = complaints.map(transformComplaint);
    res
      .status(200)
      .json({
        success: true,
        data,
        meta: { total, page: Number(page), limit: Number(limit) },
      });
  } catch (err) {
    console.error("adminListComplaints error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, assignedDepartment, assignedTo, priority } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint)
      return res
        .status(404)
        .json({ success: false, message: "Complaint not found" });

    if (status) complaint.status = status;
    if (assignedDepartment) complaint.assignedDepartment = assignedDepartment;
    if (assignedTo) complaint.assignedTo = assignedTo;
    if (priority) complaint.priority = priority;

    await complaint.save();

    // create alerts for the complaint owner about status/assignment/priority changes
    try {
      const ownerId = complaint.userId;
      const msgParts = [];
      if (status) msgParts.push(`Status changed to ${complaint.status}`);
      if (assignedDepartment)
        msgParts.push(`Assigned to ${assignedDepartment}`);
      if (priority) msgParts.push(`Priority set to ${complaint.priority}`);
      const message = msgParts.join(". ");
      if (message) {
        await createAlert({
          userId: ownerId,
          complaintId: complaint._id,
          type: "status_change",
          message,
        });
      }
    } catch (ae) {
      console.error("alert create error:", ae);
    }

    // if resolved or rejected, remove from user's active complaints
    if (["resolved", "rejected"].includes(complaint.status)) {
      await removeActiveComplaint(complaint.userId, complaint._id);
    }

    res
      .status(200)
      .json({
        success: true,
        message: "Complaint updated",
        data: transformComplaint(complaint),
      });
  } catch (err) {
    console.error("updateComplaintStatus error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const deleteComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const complaint = await Complaint.findById(id);
    if (!complaint)
      return res
        .status(404)
        .json({ success: false, message: "Complaint not found" });

    // only owner or admin/officer can delete — check ownership
    if (
      complaint.userId.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res
        .status(403)
        .json({
          success: false,
          message: "Not authorized to delete this complaint",
        });
    }

    await Complaint.findByIdAndDelete(id);
    await removeActiveComplaint(complaint.userId, complaint._id);

    res.status(200).json({ success: true, message: "Complaint deleted" });
  } catch (err) {
    console.error("deleteComplaint error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
