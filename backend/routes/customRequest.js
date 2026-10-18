const express = require("express");

const CustomRequest = require("../models/CustomRequest");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// Customer: Create custom request
router.post("/", protect, async (req, res) => {
  try {
    const {
      customerName,
      email,
      phone,
      garmentType,
      description,
      fabric,
      color,
      measurements,
      budget,
      eventDate,
      referenceImages,
    } = req.body;

    if (
      !customerName ||
      !email ||
      !phone ||
      !garmentType ||
      !description
    ) {
      return res.status(400).json({
        message:
          "Customer name, email, phone, garment type and description are required",
      });
    }

    const customRequest = await CustomRequest.create({
      customer: req.user.userId,
      customerName,
      email: email.toLowerCase(),
      phone,
      garmentType,
      description,
      fabric: fabric || "",
      color: color || "",
      measurements: measurements || {},
      budget: budget || null,
      eventDate: eventDate || null,
      referenceImages: referenceImages || [],
      status: "pending",
    });

    res.status(201).json({
      message: "Custom request submitted successfully",
      request: customRequest,
    });
  } catch (error) {
    console.error("Create custom request error:", error);

    res.status(500).json({
      message: "Failed to create custom request",
      error: error.message,
    });
  }
});

// Customer: Get own custom requests
router.get("/my-requests", protect, async (req, res) => {
  try {
    const requests = await CustomRequest.find({
      customer: req.user.userId,
    }).sort({
      createdAt: -1,
    });

    res.json(requests);
  } catch (error) {
    console.error("Get customer custom requests error:", error);

    res.status(500).json({
      message: "Failed to fetch custom requests",
    });
  }
});

// Customer: Get one own request
router.get("/:id", protect, async (req, res) => {
  try {
    const request = await CustomRequest.findOne({
      _id: req.params.id,
      customer: req.user.userId,
    });

    if (!request) {
      return res.status(404).json({
        message: "Custom request not found",
      });
    }

    res.json(request);
  } catch (error) {
    console.error("Get custom request error:", error);

    res.status(500).json({
      message: "Failed to fetch custom request",
    });
  }
});

// Admin: Get all custom requests
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const requests = await CustomRequest.find()
      .populate("customer", "name email phone")
      .sort({
        createdAt: -1,
      });

    res.json(requests);
  } catch (error) {
    console.error("Get all custom requests error:", error);

    res.status(500).json({
      message: "Failed to fetch custom requests",
    });
  }
});

// Admin: Update custom request status and internal notes
router.patch(
  "/admin/:id/status",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const { status, adminNotes } = req.body;

      const allowedStatuses = [
        "pending",
        "reviewing",
        "accepted",
        "in_progress",
        "completed",
        "rejected",
      ];

      const updateData = {};

      // Validate status only when a status is supplied.
      if (status !== undefined) {
        if (!allowedStatuses.includes(status)) {
          return res.status(400).json({
            message: "Invalid custom request status",
          });
        }

        updateData.status = status;
      }

      // Allow internal notes to be saved independently.
      if (adminNotes !== undefined) {
        if (typeof adminNotes !== "string") {
          return res.status(400).json({
            message: "Internal notes must be text",
          });
        }

        updateData.adminNotes = adminNotes;
      }

      // Reject requests that contain neither field.
      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          message: "Provide a status or internal notes to update",
        });
      }

      const request = await CustomRequest.findByIdAndUpdate(
        req.params.id,
        updateData,
        {
          returnDocument: "after",
          runValidators: true,
        }
      ).populate("customer", "name email phone");

      if (!request) {
        return res.status(404).json({
          message: "Custom request not found",
        });
      }

      res.json({
        message: status !== undefined
          ? "Custom request updated successfully"
          : "Internal notes saved successfully",
        request,
      });
    } catch (error) {
      console.error("Update custom request error:", error);

      res.status(500).json({
        message: "Failed to update custom request",
      });
    }
  }
);


module.exports = router;