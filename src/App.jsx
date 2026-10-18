import { useState, useEffect, useRef } from "react";
import {
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_CUSTOM_REQUESTS,
  INITIAL_REVIEWS,
  INITIAL_CUSTOMERS,
} from "./data/mockData";
import { Navbar } from "./components/customer/Navbar";
import { CustomerAuth } from "./components/customer/CustomerAuth";
import { Hero } from "./components/customer/Hero";
import { NewArrivals } from "./components/customer/NewArrivals";
import { CollectionsOverview } from "./components/customer/CollectionsOverview";
import { CustomMadeSection } from "./components/customer/CustomMadeSection";
import { AboutSection } from "./components/customer/AboutSection";
import { CustomerReviews } from "./components/customer/CustomerReviews";
import { Footer } from "./components/customer/Footer";
import { CollectionsPage } from "./components/customer/CollectionsPage";
import { ProductDetailModal } from "./components/customer/ProductDetailModal";
import { CustomizationModal } from "./components/customer/CustomizationModal";
import { CartDrawer } from "./components/customer/CartDrawer";
import { OrdersPage } from "./components/customer/OrdersPage";
import { WishlistPage } from "./components/customer/WishlistPage";
import { AddReviewModal } from "./components/customer/AddReviewModal";
import { NoolKadhaiLogo } from "./components/common/NoolKadhaiLogo";
import { AdminSidebar } from "./components/admin/AdminSidebar";
import { AdminOverview } from "./components/admin/AdminOverview";
import { AdminProducts } from "./components/admin/AdminProducts";
import { AdminOrders } from "./components/admin/AdminOrders";
import { AdminCustomRequests } from "./components/admin/AdminCustomRequests";
import { AdminReviews } from "./components/admin/AdminReviews";
import { AdminCustomers } from "./components/admin/AdminCustomers";
import { Toast } from "./components/common/Toast";
import { Store, Menu, X } from "lucide-react";
export default function App() {
  const [viewMode, setViewMode] = useState("customer");
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [customRequests, setCustomRequests] = useState(INITIAL_CUSTOM_REQUESTS);
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [customerTab, setCustomerTab] = useState("home");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState([]);
  const [cartWishlistLoaded, setCartWishlistLoaded] = useState(false);
  const cartWishlistOwnerRef = useRef(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customPrefillProduct, setCustomPrefillProduct] = useState(null);
  const [isAddReviewOpen, setIsAddReviewOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [adminTab, setAdminTab] = useState("overview");
  const [selectedCustomRequestForDetail, setSelectedCustomRequestForDetail] =
    useState(null);
  const [adminMobileMenuOpen, setAdminMobileMenuOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
const [currentUser, setCurrentUser] = useState(() => {
  try {
    const savedUser = localStorage.getItem("noolkadhai_user");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
});

useEffect(() => {
  const fetchCustomRequests = async () => {
    try {
      const token = localStorage.getItem("noolkadhai_token");
      const userData = localStorage.getItem("noolkadhai_user");

      if (!token || !userData) return;

      const user = JSON.parse(userData);

      // Fetch requests only for an authenticated admin.
      if (user.role !== "admin") return;

      const response = await fetch(
        "http://localhost:5000/api/custom-requests/admin/all",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load custom requests.");
      }

      const requests = Array.isArray(result) ? result : result.requests;

      if (!Array.isArray(requests)) {
        throw new Error("Unexpected response from the custom requests API.");
      }

      const formattedRequests = requests.map((req) => ({
        ...req,
        id: req._id,
        internalNotes: req.adminNotes || "",
        name: req.customerName,
        dressType: req.garmentType,
        occasion: req.measurements?.occasion || "",
        preferredColor: req.color || "",
        fabricPreference: req.fabric || "",
        sizeMeasurements: req.measurements?.details || "",
        customerMessage: req.description || "",
        referenceImage: req.referenceImages?.[0] || "",
        requestedDate: req.createdAt
          ? new Date(req.createdAt).toLocaleString("en-GB")
          : "",
        status:
          req.status === "in_progress"
            ? "In Production"
            : req.status === "completed"
              ? "Completed"
              : req.status?.charAt(0).toUpperCase() +
                req.status?.slice(1),
      }));

      setCustomRequests(formattedRequests);
    } catch (error) {
      console.error("Fetch custom requests error:", error);
      showToast(error.message || "Unable to load custom requests.");
    }
  };

  fetchCustomRequests();
}, []);

// Save each customer's cart and wishlist separately
useEffect(() => {
  if (!currentUser || !cartWishlistLoaded) return;

  const customerKey = String(
    currentUser.id || currentUser._id || currentUser.email
  );

  // Save only if the loaded data belongs to the current customer
  if (cartWishlistOwnerRef.current !== customerKey) return;

  localStorage.setItem(
    `noolkadhai_cart_${customerKey}`,
    JSON.stringify(cart)
  );

  localStorage.setItem(
    `noolkadhai_wishlist_${customerKey}`,
    JSON.stringify(wishlist)
  );
}, [cart, wishlist, currentUser, cartWishlistLoaded]);

  useEffect(() => {
  const fetchProducts = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/products");

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

const data = await response.json();

const formattedProducts = data.map((product) => ({
  ...product,

  // Preserve the frontend's existing product identifier.
  id: product._id,

  // Preserve the original boutique product code.
  productCode: product.productCode,

  // Map MongoDB inventory fields to the frontend format.
  inStock: product.stock,

  // Map the new-product badge.
  isNew: product.isFirst,
}));

setProducts(formattedProducts);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  fetchProducts();
}, []);

useEffect(() => {
  const fetchMyOrders = async () => {
    const token = localStorage.getItem("noolkadhai_token");

    // No logged-in customer: do not load sample orders.
    if (!token) {
      setOrders([]);
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/orders/my-orders",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch your orders.");
      }

      const savedOrders = Array.isArray(data)
        ? data
        : Array.isArray(data.orders)
          ? data.orders
          : [];

      const formattedOrders = savedOrders.map((order) => {
        const total = Number(order.totalAmount || 0);

        return {
          ...order,
          id: order.orderNumber || order._id,
          _id: order._id,
          customerName: order.shippingAddress?.fullName || "",
          customerEmail: "",
          customerPhone: order.shippingAddress?.phone || "",
          items: (order.items || []).map((item) => ({
            productId: item.product,
            productName: item.name,
            name: item.name,
            size: item.size,
            quantity: item.quantity,
            price: item.price,
            image: item.image,
          })),
          numericTotal: total,
          totalAmount: `₹${total.toLocaleString("en-IN")}`,
          date: new Date(order.createdAt || Date.now()).toLocaleDateString(
            "en-GB",
            {
              day: "2-digit",
              month: "short",
              year: "numeric",
            },
          ),
          paymentStatus: order.paymentStatus,
          status: order.orderStatus,
          shippingAddress: order.shippingAddress,
        };
      });

      setOrders(formattedOrders);
    } catch (error) {
      console.error("Failed to load customer orders:", error);
    }
  };

  fetchMyOrders();
}, []);

  // Discreet Owner / Admin Access for Boutique Staff (Alt+Shift+A or #admin in URL)
  useEffect(() => {
    const handleCheckAdminTrigger = () => {
      if (
        window.location.hash.toLowerCase() === "#admin" ||
        window.location.search.toLowerCase().includes("admin=true")
      ) {
        setViewMode("admin");
      }
    };
    handleCheckAdminTrigger();
    window.addEventListener("hashchange", handleCheckAdminTrigger);

    const handleKeyDown = (e) => {
      // Alt + Shift + A or Ctrl + Alt + A to toggle Owner Admin Portal
      if ((e.altKey && e.shiftKey && (e.key === "A" || e.key === "a")) || (e.ctrlKey && e.altKey && (e.key === "A" || e.key === "a"))) {
        e.preventDefault();
        setViewMode((prev) => (prev === "admin" ? "customer" : "admin"));
        showToast("Switched portal mode (Owner Access)");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("hashchange", handleCheckAdminTrigger);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLoginSuccess = ({ user, token }) => {
  // Stop automatic saving while loading customer data
  setCartWishlistLoaded(false);

  // Save login information
  localStorage.setItem("noolkadhai_user", JSON.stringify(user));
  localStorage.setItem("noolkadhai_token", token);

  // Identify the customer
  const customerKey = user.id || user._id || user.email;
  cartWishlistOwnerRef.current = String(customerKey);

  // Load the customer's saved cart and wishlist
  try {
    const savedCart = localStorage.getItem(
      `noolkadhai_cart_${customerKey}`
    );

    const savedWishlist = localStorage.getItem(
      `noolkadhai_wishlist_${customerKey}`
    );

    setCart(savedCart ? JSON.parse(savedCart) : []);
    setWishlist(savedWishlist ? JSON.parse(savedWishlist) : []);
  } catch (error) {
    console.error("Failed to load cart or wishlist:", error);
    setCart([]);
    setWishlist([]);
  }

  // Update the current user
  setCurrentUser(user);
  setIsAuthOpen(false);

  // Allow saving after the customer data has loaded
  setCartWishlistLoaded(true);

  // Preserve existing navigation
  if (user.role === "admin") {
    setViewMode("admin");
    setAdminTab("overview");
  } else {
    setViewMode("customer");
  }
};

const handleLogout = () => {
  // Stop saving before clearing the current customer's data
  setCartWishlistLoaded(false);

  // Clear the current customer reference
  cartWishlistOwnerRef.current = null;

  // Clear cart and wishlist from the screen
  setCart([]);
  setWishlist([]);

  // Remove login information
  localStorage.removeItem("noolkadhai_user");
  localStorage.removeItem("noolkadhai_token");

  // Clear the current user
  setCurrentUser(null);
  setViewMode("customer");
};

  const navigateToCustomerTab = (tab) => {
    setCustomerTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const showToast = (msg) => {
    setToastMessage(msg);
  };
  const handleToggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        showToast("Piece removed from saved items");
        return prev.filter((id) => id !== productId);
      } else {
        showToast("Piece saved to your boutique wishlist");
        return [...prev, productId];
      }
    });
  };
  const handleAddToCart = (product, size) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.product.id === product.id && item.selectedSize === size,
      );
      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx].quantity += 1;
        return copy;
      }
      return [...prev, { product, selectedSize: size, quantity: 1 }];
    });
    showToast(`Added ${product.name} (Size ${size}) to shopping bag`);
  };
  const handleUpdateCartQuantity = (productId, size, quantity) => {
    if (quantity <= 0) {
      handleRemoveCartItem(productId, size);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId && item.selectedSize === size
          ? { ...item, quantity }
          : item,
      ),
    );
  };
  const handleRemoveCartItem = (productId, size) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(item.product.id === productId && item.selectedSize === size),
      ),
    );
  };
  const handleCompleteCheckout = async (orderData) => {
  try {
    const token = localStorage.getItem("noolkadhai_token");

    if (!token) {
      showToast("Please log in before placing your order.");
      setIsAuthOpen(true);
      return;
    }

    if (!cart.length) {
      showToast("Your cart is empty.");
      return;
    }

    const items = cart.map((item) => ({
      productId: item.product._id || item.product.id,
      quantity: item.quantity,
      size: item.selectedSize || "",
    }));

    const shippingAddress = orderData.shippingAddress;

    const response = await fetch("http://localhost:5000/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        items,
        shippingAddress,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to place your order.");
    }

    const savedOrder = data.order;

    const totalNumeric = savedOrder.totalAmount;

    const newOrder = {
      id: savedOrder.orderNumber || savedOrder._id,
      _id: savedOrder._id,
      customerName: orderData.customerName,
      customerEmail: orderData.customerEmail,
      customerPhone: orderData.customerPhone,
      items: savedOrder.items.map((item) => ({
        productId: item.product,
        productName: item.name,
        size: item.size,
        quantity: item.quantity,
        price: item.price,
        image: item.image,
      })),
      totalAmount: `₹${totalNumeric.toLocaleString("en-IN")}`,
      numericTotal: totalNumeric,
      date: new Date(savedOrder.createdAt || Date.now()).toLocaleDateString(
        "en-GB",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        },
      ),
      paymentStatus: savedOrder.paymentStatus,
      status: savedOrder.orderStatus,
      shippingAddress: savedOrder.shippingAddress,
    };

    setOrders((prev) => [newOrder, ...prev]);

    setCustomers((prev) => {
      const existing = prev.find(
        (customer) => customer.phone === orderData.customerPhone,
      );

      if (existing) {
        return prev.map((customer) =>
          customer.phone === orderData.customerPhone
            ? {
                ...customer,
                ordersCount: (customer.ordersCount || 0) + 1,
              }
            : customer,
        );
      }

      return [
        {
          id: `CUST-0${prev.length + 1}`,
          name: orderData.customerName,
          email: orderData.customerEmail,
          phone: orderData.customerPhone,
          ordersCount: 1,
          totalSpent: `₹${totalNumeric.toLocaleString("en-IN")}`,
          joinedDate: "Oct 2026",
          status: "New",
        },
        ...prev,
      ];
    });

    setCart([]);

    showToast(
      `Order ${newOrder.id} confirmed! Our Salem atelier is preparing your pieces.`,
    );

    return newOrder.id;
  } catch (error) {
    console.error("Checkout error:", error);
    showToast(error.message || "Unable to place your order. Please try again.");
    return;
  }
};
  const handleOpenCustomWithProduct = (product) => {
    setSelectedProduct(null);
    setCustomPrefillProduct(product);
    setIsCustomModalOpen(true);
  };

  const handleSubmitCustomRequest = async (data) => {
  try {
    const token = localStorage.getItem("noolkadhai_token");

    // Make sure the customer is logged in
    if (!token) {
      showToast("Please log in to submit a custom request.");
      setIsAuthOpen(true);
      return null;
    }

    // Convert frontend form fields to backend field names
    const requestData = {
      customerName: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      garmentType: data.dressType,
      description:
        data.customerMessage ||
        "Looking for personalized tailoring consultation.",
      fabric: data.fabricPreference || "",
      color: data.preferredColor || "",
      measurements: {
        details:
          data.sizeMeasurements ||
          "Will provide over phone/consultation",
        occasion: data.occasion || "",
      },
      budget: data.budget
  ? Number(data.budget.match(/\d[\d,]*/)?.[0].replace(/,/g, ""))
  : null,
      referenceImages: data.referenceImage
        ? [data.referenceImage]
        : [],
    };

    // Submit the request to the backend
    const response = await fetch(
      "http://localhost:5000/api/custom-requests",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestData),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Failed to submit custom request."
      );
    }

    // Use the ID returned by MongoDB
    const savedRequest = result.request;
    const newId = savedRequest._id;

    // Update the frontend with the saved request
    setCustomRequests((prev) => [
      {
        ...savedRequest,
        id: newId,
        requestedDate: new Date(
          savedRequest.createdAt || Date.now()
        ).toLocaleString("en-GB"),
        status: savedRequest.status,
      },
      ...prev,
    ]);

    showToast("Your custom request was submitted successfully.");

    return newId;
  } catch (error) {
    console.error("Submit custom request error:", error);
    showToast(error.message || "Unable to submit your custom request.");
    return null;
  }
};

  const handleSubmitReview = (reviewData) => {
    const newRev = {
      id: `REV-${Math.floor(100 + Math.random() * 900)}`,
      customerName: reviewData.customerName,
      rating: reviewData.rating,
      review: reviewData.review,
      date: /* @__PURE__ */ new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: "pending",
      // REQUIRED: Held for owner moderation
      occasion: reviewData.occasion,
    };
    setReviews((prev) => [newRev, ...prev]);
    showToast("Your testimonial has been submitted for atelier verification.");
  };
  const handleUpdateOrderStatus = (orderId, status) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o)),
    );
    showToast(`Order ${orderId} updated to ${status}`);
  };

  const handleUpdateCustomRequestStatus = async (requestId, status) => {
  try {
    const token = localStorage.getItem("noolkadhai_token");

    if (!token) {
      showToast("Please log in as admin.");
      return;
    }

    const statusMap = {
      Pending: "pending",
      Reviewing: "reviewing",
      Accepted: "accepted",
      "In Production": "in_progress",
      Ready: "completed",
      Completed: "completed",
      Rejected: "rejected",
    };

    const response = await fetch(
      `http://localhost:5000/api/custom-requests/admin/${requestId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: statusMap[status] || status.toLowerCase(),
        }),
      },
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to update request status.");
    }

    const updatedRequest = result.request;

    setCustomRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              ...updatedRequest,
              id: updatedRequest._id || requestId,
              name: updatedRequest.customerName || r.name,
              dressType: updatedRequest.garmentType || r.dressType,
              status,
            }
          : r,
      ),
    );

    showToast(`Custom request status updated to ${status}.`);
  } catch (error) {
    console.error("Update custom request status error:", error);
    showToast(error.message || "Unable to update request status.");
  }
};

const handleSaveInternalNotes = async (requestId, notes) => {
  try {
    const token = localStorage.getItem("noolkadhai_token");

    if (!token) {
      showToast("Please log in as admin.");
      return false;
    }

    const response = await fetch(
      `http://localhost:5000/api/custom-requests/admin/${requestId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          adminNotes: notes,
        }),
      },
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Failed to save internal notes.",
      );
    }

    setCustomRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, internalNotes: notes }
          : r,
      ),
    );

    showToast("Atelier internal notes saved successfully.");
    return true;
  } catch (error) {
    console.error("Save internal notes error:", error);
    showToast(error.message || "Unable to save internal notes.");
    return false;
  }
};

  const handleApproveReview = (reviewId) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, status: "approved" } : r)),
    );
    showToast("Review approved! It is now live on the boutique storefront.");
  };
  const handleRejectReview = (reviewId) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, status: "rejected" } : r)),
    );
    showToast("Review marked as rejected.");
  };
  const handleDeleteReview = (reviewId) => {
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    showToast("Review deleted from records.");
  };
const handleAddProduct = async (prod) => {
  try {
    const response = await fetch("http://localhost:5000/api/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        productCode: `NK-PRD-${Date.now()}`,
        name: prod.name,
        category: prod.category,
        price: prod.price,
        numericPrice: Number(prod.numericPrice),
        image: prod.image,
        gallery: prod.gallery || [prod.image],
        fabric: prod.fabric || "",
        color: prod.color || "",
        sizes: prod.sizes || [],
        stock: Number(prod.inStock ?? 0),
        isFirst: Boolean(prod.isNew),
        isVisible: prod.isVisible ?? true,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to add product");
    }

    const newProduct = {
      ...data,
      id: data._id,
      productCode: data.productCode,
      inStock: data.stock,
      isNew: data.isFirst,
    };

    setProducts((prev) => [newProduct, ...prev]);

    showToast(`Added new piece "${newProduct.name}" to catalog.`);
  } catch (error) {
    console.error("Add product error:", error);
    showToast(error.message || "Failed to add product.");
  }
};
const handleUpdateProduct = async (updated) => {
  try {
    const productId = updated._id || updated.id;

    const response = await fetch(
      `http://localhost:5000/api/products/${productId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productCode: updated.productCode,
          name: updated.name,
          category: updated.category,
          price: updated.price,
          numericPrice: Number(updated.numericPrice),
          image: updated.image,
          gallery: updated.gallery || [updated.image],
          fabric: updated.fabric || "",
          color: updated.color || "",
          sizes: updated.sizes || [],
          stock: Number(updated.inStock ?? 0),
          isFirst: Boolean(updated.isNew),
          isVisible: updated.isVisible ?? true,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update product");
    }

    const updatedProduct = {
      ...data,
      id: data._id,
      inStock: data.stock,
      isNew: data.isFirst,
    };

    setProducts((prev) =>
      prev.map((p) =>
        (p._id || p.id) === data._id ? updatedProduct : p
      )
    );

    showToast(`Updated "${updatedProduct.name}" specifications.`);
  } catch (error) {
    console.error("Update product error:", error);
    showToast(error.message || "Failed to update product.");
  }
};
const handleDeleteProduct = async (productId) => {
  try {
    const product = products.find(
      (p) => (p._id || p.id) === productId
    );

    if (!product) {
      throw new Error("Product not found.");
    }

    const mongoId = product._id || product.id;

    const response = await fetch(
      `http://localhost:5000/api/products/${mongoId}`,
      {
        method: "DELETE",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete product");
    }

    setProducts((prev) =>
      prev.filter((p) => (p._id || p.id) !== mongoId)
    );

    showToast("Product removed from catalog.");
  } catch (error) {
    console.error("Delete product error:", error);
    showToast(error.message || "Failed to delete product.");
  }
};
const handleToggleVisibility = async (productId) => {
  try {
    const product = products.find(
      (p) => (p._id || p.id) === productId
    );

    if (!product) {
      throw new Error("Product not found.");
    }

    const mongoId = product._id || product.id;
    const newVisibility = !product.isVisible;

    const response = await fetch(
      `http://localhost:5000/api/products/${mongoId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isVisible: newVisibility,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update visibility");
    }

    setProducts((prev) =>
      prev.map((p) =>
        (p._id || p.id) === mongoId
          ? { ...p, isVisible: data.isVisible }
          : p
      )
    );

    showToast(
      newVisibility
        ? "Product published to boutique."
        : "Product hidden from boutique."
    );
  } catch (error) {
    console.error("Visibility update error:", error);
    showToast(error.message || "Failed to update visibility.");
  }
};
  const handleSelectCategoryFromOverview = (cat) => {
    setSelectedCategory(cat);
    navigateToCustomerTab("collections");
  };
  const pendingReviewsCount = reviews.filter(
    (r) => r.status === "pending",
  ).length;
  const pendingCustomRequestsCount = customRequests.filter(
    (r) => r.status === "Pending" || r.status === "Reviewing",
  ).length;
  return (
    <div className="min-h-screen paper-texture flex flex-col font-sans selection:bg-[#B47A24] selection:text-[#FFF8ED]">
      {/* ========================================================= */}
      {/* 1. CUSTOMER STOREFRONT VIEW                               */}
      {/* ========================================================= */}
      {viewMode === "customer" && (
        <div className="flex-1 flex flex-col">
          {/* Main Navigation */}
          <Navbar
            activeTab={customerTab}
            setActiveTab={navigateToCustomerTab}
            wishlistCount={wishlist.length}
            cartCount={cart.reduce((s, i) => s + i.quantity, 0)}
            onOpenCart={() => setIsCartOpen(true)}
            onSwitchToAdmin={() => setViewMode("admin")}
            onOpenCustomModal={() => {
              setCustomPrefillProduct(null);
              setIsCustomModalOpen(true);
            }}
            currentUser={currentUser}
            onOpenAuth={() => setIsAuthOpen(true)}
            onLogout={handleLogout}
          />

          {/* Main Customer Content Pages */}
          <main className="flex-1">
            {customerTab === "home" && (
              <>
                <Hero
                  onExploreCollection={() => {
                    setSelectedCategory("All");
                    navigateToCustomerTab("collections");
                  }}
                  onCreateYourLook={() => {
                    setCustomPrefillProduct(null);
                    setIsCustomModalOpen(true);
                  }}
                />

                <NewArrivals
                  products={products}
                  wishlist={wishlist}
                  onToggleWishlist={handleToggleWishlist}
                  onSelectProduct={(p) => setSelectedProduct(p)}
                  onViewAll={() => {
                    setSelectedCategory("All");
                    navigateToCustomerTab("collections");
                  }}
                />

                <CollectionsOverview
                  onSelectCategory={handleSelectCategoryFromOverview}
                />

                <CustomMadeSection
                  onOpenCustomModal={() => {
                    setCustomPrefillProduct(null);
                    setIsCustomModalOpen(true);
                  }}
                />

                <CustomerReviews
                  reviews={reviews}
                  onOpenAddReview={() => setIsAddReviewOpen(true)}
                />
              </>
            )}

            {customerTab === "collections" && (
              <div className="bg-white min-h-[70vh]">
                <CollectionsPage
                  products={products}
                  selectedCategory={selectedCategory}
                  onCategoryChange={setSelectedCategory}
                  wishlist={wishlist}
                  onToggleWishlist={handleToggleWishlist}
                  onSelectProduct={(p) => setSelectedProduct(p)}
                />
              </div>
            )}

            {customerTab === "about" && (
              <div>
                <AboutSection />
                <CustomMadeSection
                  onOpenCustomModal={() => {
                    setCustomPrefillProduct(null);
                    setIsCustomModalOpen(true);
                  }}
                />
              </div>
            )}

            {customerTab === "orders" && (
              <div className="bg-[#F6E9D5]/40 min-h-[70vh]">
                <OrdersPage
                  orders={orders}
                  onExploreCollections={() => {
                    setSelectedCategory("All");
                    navigateToCustomerTab("collections");
                  }}
                />
              </div>
            )}

            {customerTab === "wishlist" && (
              <div className="bg-white min-h-[70vh]">
                <WishlistPage
                  products={products}
                  wishlistIds={wishlist}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToCart={handleAddToCart}
                  onSelectProduct={(p) => setSelectedProduct(p)}
                  onExploreCollections={() => {
                    setSelectedCategory("All");
                    navigateToCustomerTab("collections");
                  }}
                />
              </div>
            )}
          </main>

          {/* Customer Footer */}
          <Footer
            onNavigate={navigateToCustomerTab}
            onOpenCustomModal={() => {
              setCustomPrefillProduct(null);
              setIsCustomModalOpen(true);
            }}
            onSwitchToAdmin={() => setViewMode("admin")}
          />

          {/* Modals & Drawers */}
          <ProductDetailModal
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={handleAddToCart}
            isWishlisted={
              selectedProduct ? wishlist.includes(selectedProduct.id) : false
            }
            onToggleWishlist={handleToggleWishlist}
            onOpenCustomWithProduct={handleOpenCustomWithProduct}
          />

          <CustomizationModal
            isOpen={isCustomModalOpen}
            onClose={() => {
              setIsCustomModalOpen(false);
              setCustomPrefillProduct(null);
            }}
            prefilledProduct={customPrefillProduct}
            onSubmitRequest={handleSubmitCustomRequest}
          />

          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            cartItems={cart}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            onCompleteCheckout={handleCompleteCheckout}
            onNavigateToOrders={() => navigateToCustomerTab("orders")}
          />

          <AddReviewModal
            isOpen={isAddReviewOpen}
            onClose={() => setIsAddReviewOpen(false)}
            onSubmitReview={handleSubmitReview}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. BOUTIQUE OWNER ADMIN DASHBOARD                         */}
      {/* ========================================================= */}
      {viewMode === "admin" && (
        <div className="flex-1 flex flex-col lg:flex-row bg-[#F6E9D5]/30 min-h-screen">
          {/* Mobile Admin Header */}
          <div className="lg:hidden bg-[#4A1719] text-[#FFF8ED] p-3.5 flex items-center justify-between border-b border-[#D8BFA0]/30">
            <div className="flex items-center gap-2.5">
              <NoolKadhaiLogo
                variant="mark"
                light={true}
                className="w-8 h-8 flex-shrink-0"
              />
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="font-serif text-lg font-bold">NOOL</span>
                  <span
                    className="text-sm font-bold"
                    style={{ fontFamily: '"Noto Serif Tamil", serif' }}
                  >
                    கதை
                  </span>
                </div>
                <span className="text-[9px] text-[#B47A24] block uppercase tracking-wider">
                  Owner Portal
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setViewMode("customer")}
                className="text-xs text-[#FFF8ED] bg-[#5A171B] px-3 py-1 border border-[#D8BFA0]/40 flex items-center gap-1"
              >
                <Store size={12} />
                <span>Store</span>
              </button>
              <button
                onClick={() => setAdminMobileMenuOpen(!adminMobileMenuOpen)}
                className="p-1 text-[#FFF8ED]"
              >
                {adminMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          {/* Desktop & Responsive Sidebar */}
          <div
            className={`${adminMobileMenuOpen ? "block" : "hidden"} lg:block`}
          >
            <AdminSidebar
              currentTab={adminTab}
              setCurrentTab={(t) => {
                setAdminTab(t);
                setAdminMobileMenuOpen(false);
              }}
              pendingReviewsCount={pendingReviewsCount}
              pendingCustomRequestsCount={pendingCustomRequestsCount}
              onSwitchToCustomer={() => setViewMode("customer")}
            />
          </div>

          {/* Main Admin Workspace */}
          <div className="flex-1 p-6 sm:p-8 lg:p-10 max-w-7xl overflow-y-auto">
            {adminTab === "overview" && (
              <AdminOverview
                products={products}
                orders={orders}
                customRequests={customRequests}
                reviews={reviews}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onApproveReview={handleApproveReview}
                onNavigateTab={(tab) => setAdminTab(tab)}
                onSelectCustomRequest={(req) => {
                  setSelectedCustomRequestForDetail(req);
                  setAdminTab("custom-requests");
                }}
              />
            )}

            {adminTab === "products" && (
              <AdminProducts
                products={products}
                onAddProduct={handleAddProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                onToggleVisibility={handleToggleVisibility}
              />
            )}

            {adminTab === "orders" && (
              <AdminOrders
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
              />
            )}

            {adminTab === "custom-requests" && (
              <AdminCustomRequests
                requests={customRequests}
                onUpdateRequestStatus={handleUpdateCustomRequestStatus}
                onSaveInternalNotes={handleSaveInternalNotes}
                selectedRequestFromOverview={selectedCustomRequestForDetail}
                onClearSelectedFromOverview={() =>
                  setSelectedCustomRequestForDetail(null)
                }
              />
            )}

            {adminTab === "reviews" && (
              <AdminReviews
                reviews={reviews}
                onApproveReview={handleApproveReview}
                onRejectReview={handleRejectReview}
                onDeleteReview={handleDeleteReview}
              />
            )}

            {adminTab === "customers" && (
              <AdminCustomers customers={customers} />
            )}
          </div>
        </div>
      )}

    {/* Customer Login and Register */}
      {isAuthOpen && (
        <CustomerAuth
          onLoginSuccess={handleLoginSuccess}
          onClose={() => setIsAuthOpen(false)}
        />
      )}

      {/* Boutique Toast Notification */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}
    </div>
  );
}
