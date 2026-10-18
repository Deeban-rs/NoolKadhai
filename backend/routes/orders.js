const express = require("express");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// Create order
router.post("/", protect, async (req, res) => {
  try {
    const { items, shippingAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Order must contain at least one product",
      });
    }

    if (!shippingAddress) {
      return res.status(400).json({
        message: "Shipping address is required",
      });
    }

    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      if (!mongoose.Types.ObjectId.isValid(item.productId)) {
        return res.status(400).json({
          message: "Invalid product ID",
        });
      }

      const product = await Product.findById(item.productId);

      if (!product) {
        return res.status(404).json({
          message: `Product not found: ${item.productId}`,
        });
      }

      if (!product.isVisible) {
        return res.status(400).json({
          message: `${product.name} is not available`,
        });
      }

      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: `Invalid quantity for ${product.name}`,
        });
      }

      if (product.stock < quantity) {
        return res.status(400).json({
          message: `Only ${product.stock} item(s) available for ${product.name}`,
        });
      }

      const itemPrice = product.numericPrice;
      const itemTotal = itemPrice * quantity;

      orderItems.push({
        product: product._id,
        productCode: product.productCode,
        name: product.name,
        image: product.image,
        quantity,
        price: itemPrice,
        size: item.size || "",
      });

      subtotal += itemTotal;
    }

    const shippingCharge = subtotal >= 20000 ? 0 : 100;
    const totalAmount = subtotal + shippingCharge;

    const orderNumber = `NK-${Date.now()}`;

    const order = await Order.create({
      orderNumber,
      customer: req.user.userId,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingCharge,
      totalAmount,
      paymentStatus: "pending",
      orderStatus: "placed",
    });

    // Reduce stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: {
          stock: -Number(item.quantity),
        },
      });
    }

    const populatedOrder = await Order.findById(order._id)
      .populate("customer", "name email phone")
      .populate("items.product");

    res.status(201).json({
      message: "Order created successfully",
      order: populatedOrder,
    });
  } catch (error) {
    console.error("Create order error:", error);

    res.status(500).json({
      message: "Failed to create order",
      error: error.message,
    });
  }
});

// Get logged-in customer's orders
router.get("/my-orders", protect, async (req, res) => {
  try {
    const orders = await Order.find({
      customer: req.user.userId,
    })
      .populate("items.product")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error("Get customer orders error:", error);

    res.status(500).json({
      message: "Failed to fetch orders",
    });
  }
});

// Get one customer's own order
router.get("/:id", protect, async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user.userId,
    }).populate("items.product");

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.json(order);
  } catch (error) {
    console.error("Get order error:", error);

    res.status(500).json({
      message: "Failed to fetch order",
    });
  }
});

// Admin: Get all orders
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("customer", "name email phone")
      .populate("items.product")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error("Get all orders error:", error);

    res.status(500).json({
      message: "Failed to fetch all orders",
    });
  }
});

// Admin: Get any order
router.get("/admin/:id", protect, adminOnly, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer", "name email phone")
      .populate("items.product");

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.json(order);
  } catch (error) {
    console.error("Get admin order error:", error);

    res.status(500).json({
      message: "Failed to fetch order",
    });
  }
});

// Admin: Update order status
router.patch("/admin/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const { orderStatus } = req.body;

    const allowedStatuses = [
      "placed",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        orderStatus,
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("customer", "name email phone")
      .populate("items.product");

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    res.status(500).json({
      message: "Failed to update order status",
    });
  }
});

// Admin: Update payment status
router.patch(
  "/admin/:id/payment-status",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const { paymentStatus } = req.body;

      const allowedStatuses = [
        "pending",
        "paid",
        "failed",
        "refunded",
      ];

      if (!allowedStatuses.includes(paymentStatus)) {
        return res.status(400).json({
          message: "Invalid payment status",
        });
      }

      const order = await Order.findByIdAndUpdate(
        req.params.id,
        {
          paymentStatus,
        },
        {
          new: true,
          runValidators: true,
        }
      )
        .populate("customer", "name email phone")
        .populate("items.product");

      if (!order) {
        return res.status(404).json({
          message: "Order not found",
        });
      }

      res.json({
        message: "Payment status updated successfully",
        order,
      });
    } catch (error) {
      console.error("Update payment status error:", error);

      res.status(500).json({
        message: "Failed to update payment status",
      });
    }
  }
);

module.exports = router;