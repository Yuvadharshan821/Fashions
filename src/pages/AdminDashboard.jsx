
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useProducts } from "../context/ProductContext";

import {
  subscribeToOrdersDB,
  subscribeToUsersCountDB,
  addProductToDB,
  updateProductInDB,
  deleteProductFromDB,
  updateOrderStatusInDB,
  addBrandToDB,
  updateBrandInDB,
  deleteBrandFromDB,
  validateProductItem,
  executeBulkProductImport
} from "../firebase/services";

import { COUPONS } from "../utils/seedData";

import {
  FaCrown,
  FaPlus,
  FaEdit,
  FaTrash,
  FaTimes,
  FaShoppingBag,
  FaBox,
  FaUsers,
  FaCheckCircle,
  FaExclamationTriangle,
  FaEyeSlash,
  FaLock,
  FaTags,
  FaSpinner,
  FaCheck,
  FaBroom,
  FaCheckDouble,
  FaLayerGroup,
  FaSearch
} from "react-icons/fa";

import { toast } from "react-toastify";

const DEFAULT_PRODUCT = {
  name: "",
  brand: "Nike",
  category: "Men",
  subcategory: "Shirts",
  price: 1999,
  discount: 20,
  rating: 4.5,
  colors: "Navy Blue, White, Black",
  sizes: "S, M, L, XL",
  stock: 50,
  status: "Available",
  isTrending: false,
  isBestSeller: false,
  image:
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80",
  hoverImage:
    "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80",
  description: ""
};

const CATEGORIES = [
  "Men",
  "Women",
  "Kids",
  "Footwear",
  "Beauty",
  "Accessories",
  "Electronics",
  "Home",
  "Sports"
];

const ORDER_STATUSES = [
  "Pending",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled"
];

const panelStyle = {
  backgroundColor: "#1E1E1E",
  border: "1px solid #333",
  borderRadius: "12px",
  padding: "20px",
  minWidth: 0
};

const inputStyle = {
  width: "100%",
  backgroundColor: "#141414",
  color: "#fff",
  border: "1px solid #333",
  borderRadius: "6px",
  padding: "10px",
  boxSizing: "border-box"
};

const labelStyle = {
  display: "block",
  fontSize: "12px",
  fontWeight: 700,
  color: "#ccc",
  marginBottom: "6px"
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
  gap: "12px"
};

const thStyle = {
  padding: "12px",
  textAlign: "left",
  color: "#aaa",
  backgroundColor: "#141414",
  whiteSpace: "nowrap"
};

const tdStyle = {
  padding: "12px",
  color: "#ddd",
  borderBottom: "1px solid #333"
};

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const orderColor = (status) => {
  const colors = {
    Pending: "#FF9800",
    Packed: "#8B5CF6",
    Shipped: "#3B82F6",
    Delivered: "#03A685",
    Cancelled: "#FF3F6C"
  };

  return colors[status] || "#888";
};

// ALL BUTTON STYLES - KEPT INSIDE THIS FILE

const adminButtonStyles = `
  .admin-dashboard button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 9px 13px;
    border: 1px solid transparent;
    border-radius: 6px;
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .admin-dashboard button:hover:not(:disabled) {
    filter: brightness(1.15);
    transform: translateY(-1px);
  }

  .admin-dashboard button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }

  .admin-dashboard button.btn-primary {
    background: #FF6B00;
    color: #fff;
    border-color: #FF6B00;
  }

  .admin-dashboard button.admin-blue {
    background: #3B82F6;
    border-color: #3B82F6;
    color: #fff;
  }

  .admin-dashboard button.admin-green {
    background: #03A685;
    border-color: #03A685;
    color: #fff;
  }

  .admin-dashboard button.admin-red {
    background: #FF3F6C;
    border-color: #FF3F6C;
    color: #fff;
  }

  .admin-dashboard button.admin-purple {
    background: #8B5CF6;
    border-color: #8B5CF6;
    color: #fff;
  }

  .admin-dashboard button.admin-gray {
    background: #444;
    border-color: #555;
    color: #fff;
  }

  .admin-dashboard button.admin-orange {
    background: #FF6B00;
    border-color: #FF6B00;
    color: #fff;
  }

  .admin-dashboard button.admin-tab {
    background: #292929;
    border: 1px solid #444;
    color: #aaa;
    border-bottom: 3px solid transparent;
    border-radius: 6px 6px 0 0;
  }

  .admin-dashboard button.admin-tab.active {
    background: #382416;
    color: #FF6B00;
    border-color: #FF6B00;
    border-bottom: 3px solid #FF6B00;
  }

  .admin-dashboard .admin-icon-button {
    min-width: 34px;
    min-height: 34px;
    padding: 7px;
  }

  .admin-dashboard input:focus,
  .admin-dashboard select:focus,
  .admin-dashboard textarea:focus {
    outline: none;
    border-color: #FF6B00;
    box-shadow: 0 0 0 2px rgba(255, 107, 0, 0.15);
  }

  .admin-dashboard .admin-table-button {
    margin: 2px;
  }

  .admin-dashboard .admin-modal-close {
    background: #444;
    border-color: #555;
    color: #fff;
  }

  .admin-dashboard .admin-cancel {
    background: #555;
    border-color: #666;
    color: #fff;
  }

  .admin-dashboard .spin {
    animation: admin-spin 1s linear infinite;
  }

  @keyframes admin-spin {
    to { transform: rotate(360deg); }
  }

  @media (max-width: 600px) {
    .admin-dashboard {
      overflow-x: hidden;
    }

    .admin-dashboard table {
      min-width: 850px;
    }

    .admin-dashboard button {
      max-width: 100%;
    }
  }
`;

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { products = [], brands = [] } = useProducts();

  const [orders, setOrders] = useState([]);
  const [usersCount, setUsersCount] = useState(0);
  const [activeTab, setActiveTab] = useState("products");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [newBrandName, setNewBrandName] = useState("");
  const [editingBrand, setEditingBrand] = useState(null);
  const [editBrandNameInput, setEditBrandNameInput] = useState("");

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    ...DEFAULT_PRODUCT
  });

  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [validationResult, setValidationResult] = useState(null);
  const [jsonSyntaxError, setJsonSyntaxError] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(null);
  const [importResult, setImportResult] = useState(null);

  const [busy, setBusy] = useState(false);
  const [updatingOrder, setUpdatingOrder] = useState(null);

  useEffect(() => {
    if (!isAdmin) return;

    const unsubOrders = subscribeToOrdersDB((liveOrders) => {
      setOrders(liveOrders || []);
    });

    const unsubUsers = subscribeToUsersCountDB((count) => {
      setUsersCount(count || 0);
    });

    return () => {
      if (typeof unsubOrders === "function") unsubOrders();
      if (typeof unsubUsers === "function") unsubUsers();
    };
  }, [isAdmin]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((p) => {
      const matchesSearch = [
        p.name,
        p.title,
        p.brand,
        p.category,
        p.subcategory
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      );

      const matchesStatus =
        statusFilter === "All" ||
        (p.status || "Available") === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [products, search, statusFilter]);

  const totalRevenue = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce(
      (sum, o) => sum + Number(o.totalPrice ?? o.totalAmount ?? 0),
      0
    );

  const lowStockCount = products.filter(
    (p) => Number(p.stock) > 0 && Number(p.stock) <= 10
  ).length;

  const pendingOrders = orders.filter(
    (o) => !o.status || o.status === "Pending"
  ).length;

  const updateField = (field, value) => {
    setProductForm((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const runAction = async (action, successMessage, errorMessage) => {
    if (busy) return false;

    setBusy(true);

    try {
      await action();
      toast.success(successMessage);
      return true;
    } catch (err) {
      console.error(err);
      toast.error(errorMessage);
      return false;
    } finally {
      setBusy(false);
    }
  };

  // BRAND MANAGEMENT

  const handleAddBrandSubmit = async (e) => {
    e.preventDefault();

    const name = newBrandName.trim();
    if (!name) return;

    const exists = brands.some(
      (b) =>
        String(b.brandName || b.name || "").toLowerCase() ===
        name.toLowerCase()
    );

    if (exists) {
      toast.error("This brand already exists.");
      return;
    }

    const success = await runAction(
      () => addBrandToDB(name),
      "Brand added successfully!",
      "Failed to add brand."
    );

    if (success) setNewBrandName("");
  };

  const handleUpdateBrandSubmit = async (e) => {
    e.preventDefault();

    if (!editingBrand || !editBrandNameInput.trim()) return;

    const success = await runAction(
      () =>
        updateBrandInDB(
          editingBrand.id,
          editBrandNameInput.trim()
        ),
      "Brand updated successfully!",
      "Failed to update brand."
    );

    if (success) setEditingBrand(null);
  };

  const handleDeleteBrand = async (id) => {
    if (!window.confirm("Delete this brand?")) return;

    await runAction(
      () => deleteBrandFromDB(id),
      "Brand deleted.",
      "Failed to delete brand."
    );
  };

  // PRODUCT MANAGEMENT

  const handleOpenProductModal = (prod = null) => {
    const defaultBrand =
      brands[0]?.brandName || brands[0]?.name || "Nike";

    setEditingProduct(prod);

    if (prod) {
      const image = prod.image || prod.images?.[0] || "";

      setProductForm({
        ...DEFAULT_PRODUCT,
        name: prod.name || prod.title || "",
        brand: prod.brand || defaultBrand,
        category: prod.category || "Men",
        subcategory: prod.subcategory || "Shirts",
        price: prod.price ?? 1999,
        discount: prod.discount ?? 0,
        rating: prod.rating ?? 4.5,
        colors: Array.isArray(prod.colors)
          ? prod.colors.join(", ")
          : prod.colors || "",
        sizes: Array.isArray(prod.sizes)
          ? prod.sizes.join(", ")
          : prod.sizes || "",
        stock: prod.stock ?? 50,
        status: prod.status || "Available",
        isTrending: Boolean(prod.isTrending),
        isBestSeller: Boolean(prod.isBestSeller),
        image,
        hoverImage: prod.hoverImage || prod.images?.[1] || image,
        description: prod.description || ""
      });
    } else {
      setProductForm({
        ...DEFAULT_PRODUCT,
        brand: defaultBrand
      });
    }

    setShowProductModal(true);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();

    const price = Number(productForm.price);
    const discount = Number(productForm.discount);
    const stock = Number(productForm.stock);
    const rating = Number(productForm.rating);

    if (
      !productForm.name.trim() ||
      !Number.isFinite(price) ||
      price <= 0 ||
      discount < 0 ||
      discount > 90 ||
      stock < 0 ||
      !Number.isInteger(stock) ||
      rating < 1 ||
      rating > 5
    ) {
      toast.error("Please check the product details.");
      return;
    }

    const image = productForm.image.trim();
    const hoverImage = productForm.hoverImage.trim() || image;

    const data = {
      name: productForm.name.trim(),
      title: productForm.name.trim(),
      brand: productForm.brand,
      category: productForm.category,
      subcategory: productForm.subcategory.trim(),
      price,
      discount,
      finalPrice: Math.round(price * (1 - discount / 100)),
      rating,
      colors: productForm.colors
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      sizes: productForm.sizes
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      stock,
      status: productForm.status,
      isTrending: productForm.isTrending,
      isBestSeller: productForm.isBestSeller,
      image,
      hoverImage,
      images: [image, hoverImage],
      description: productForm.description.trim()
    };

    const success = await runAction(
      () =>
        editingProduct
          ? updateProductInDB(editingProduct.id, data)
          : addProductToDB(data),
      editingProduct
        ? "Product updated successfully!"
        : "Product added successfully!",
      "Failed to save product."
    );

    if (success) setShowProductModal(false);
  };

  const handleStatusChange = async (id, status) => {
    await runAction(
      () => updateProductInDB(id, { status }),
      "Product status updated.",
      "Failed to update product status."
    );
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Delete this product permanently?")) return;

    await runAction(
      () => deleteProductFromDB(id),
      "Product deleted.",
      "Failed to delete product."
    );
  };

  // ORDER MANAGEMENT

  const handleUpdateOrderStatus = async (id, status) => {
    if (updatingOrder) return;

    setUpdatingOrder(id);

    try {
      await updateOrderStatusInDB(id, status);
      toast.success(`Order status updated to ${status}`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update order status.");
    } finally {
      setUpdatingOrder(null);
    }
  };

  // BULK IMPORT

  const handleClearBulkText = () => {
    setJsonText("");
    setValidationResult(null);
    setJsonSyntaxError("");
    setImportProgress(null);
    setImportResult(null);
  };

  const handleValidateJsonInput = () => {
    setJsonSyntaxError("");
    setValidationResult(null);
    setImportResult(null);

    if (!jsonText.trim()) {
      setJsonSyntaxError("Please paste product JSON.");
      return null;
    }

    let parsed;

    try {
      parsed = JSON.parse(jsonText);
    } catch (err) {
      setJsonSyntaxError(`Invalid JSON: ${err.message}`);
      return null;
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      setJsonSyntaxError("Enter a non-empty JSON array.");
      return null;
    }

    const validItems = [];
    const invalidItems = [];

    parsed.forEach((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        invalidItems.push({
          index: index + 1,
          name: `Product #${index + 1}`,
          errors: ["Product must be an object."]
        });
        return;
      }

      const result = validateProductItem(item, index + 1);

      if (result.isValid) {
        validItems.push(item);
      } else {
        invalidItems.push({
          index: index + 1,
          name: item.name || `Product #${index + 1}`,
          errors: result.errors || ["Validation failed."]
        });
      }
    });

    const result = {
      total: parsed.length,
      validCount: validItems.length,
      invalidCount: invalidItems.length,
      validItems,
      invalidItems
    };

    setValidationResult(result);
    return result;
  };

  const handleExecuteImport = async () => {
    if (isImporting) return;

    const result = handleValidateJsonInput();

    if (!result || result.validCount === 0) {
      toast.error("No valid products to import.");
      return;
    }

    setIsImporting(true);
    setImportProgress(null);
    setImportResult(null);

    try {
      const summary = await executeBulkProductImport(
        result.validItems,
        (progress) => setImportProgress(progress)
      );

      setImportResult({
        totalProducts: result.total,
        uploadedSuccessfully: summary.uploadedCount || 0,
        duplicateCount: summary.skippedDuplicateCount || 0,
        failedCount:
          (summary.failedCount || 0) + result.invalidCount,
        timeTaken: summary.timeTakenSeconds,
        errorDetails: [
          ...result.invalidItems.map(
            (item) =>
              `#${item.index} ${item.name}: ${item.errors.join("; ")}`
          ),
          ...(summary.errorDetails || [])
        ]
      });

      if (summary.uploadedCount > 0) {
        toast.success(
          `${summary.uploadedCount} products imported successfully!`
        );
      } else {
        toast.info("Import finished. Check the report.");
      }
    } catch (err) {
      toast.error(`Import failed: ${err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const getStatusBadge = (status) => {
    const color =
      status === "Available"
        ? "#03A685"
        : status === "Out of Stock"
        ? "#FF9800"
        : "#FF3F6C";

    return (
      <span
        style={{
          backgroundColor: color,
          color: "#fff",
          padding: "4px 8px",
          borderRadius: "5px",
          fontSize: "11px",
          fontWeight: 700,
          whiteSpace: "nowrap"
        }}
      >
        {status === "Available" ? (
          <FaCheckCircle />
        ) : status === "Out of Stock" ? (
          <FaExclamationTriangle />
        ) : (
          <FaEyeSlash />
        )}{" "}
        {status}
      </span>
    );
  };

  if (!isAdmin) {
    return (
      <div className="admin-dashboard" style={{ color: "#fff" }}>
        <style>{adminButtonStyles}</style>

        <div
          style={{
            ...panelStyle,
            maxWidth: "500px",
            margin: "40px auto",
            textAlign: "center",
            padding: "40px 20px"
          }}
        >
          <FaLock style={{ fontSize: "48px", color: "#FF6B00" }} />

          <h2 style={{ color: "#fff" }}>Admin Access Required</h2>

          <p style={{ color: "#aaa" }}>
            Please log in to access the store dashboard.
          </p>

          <button
            className="btn-primary"
            onClick={() => navigate("/admin-login")}
          >
            GO TO ADMIN LOGIN
          </button>
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: "TOTAL REVENUE",
      value: money(totalRevenue),
      icon: "₹",
      color: "#03A685"
    },
    {
      label: "TOTAL ORDERS",
      value: orders.length,
      icon: <FaShoppingBag />,
      color: "#FF6B00"
    },
    {
      label: "STORE PRODUCTS",
      value: products.length,
      icon: <FaBox />,
      color: "#FF9800"
    },
    {
      label: "REGISTERED USERS",
      value: usersCount,
      icon: <FaUsers />,
      color: "#3B82F6"
    },
    {
      label: "LOW STOCK",
      value: lowStockCount,
      icon: <FaExclamationTriangle />,
      color: "#FF9800"
    },
    {
      label: "PENDING ORDERS",
      value: pendingOrders,
      icon: <FaShoppingBag />,
      color: "#8B5CF6"
    }
  ];

  return (
    <div className="admin-dashboard" style={{ color: "#fff", minWidth: 0 }}>
      <style>{adminButtonStyles}</style>

      {/* DASHBOARD HEADER */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "24px"
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "clamp(19px, 4vw, 26px)",
              fontWeight: 900,
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <FaCrown style={{ color: "#FFD700" }} />
            STORE MANAGEMENT
          </h1>

          <p style={{ fontSize: "13px", color: "#aaa" }}>
            Yuva Fashion World · Admin Dashboard
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          <button
            className="admin-blue"
            onClick={() => setShowBulkImportModal(true)}
          >
            <FaLayerGroup /> BULK IMPORT
          </button>

          <button
            className="btn-primary"
            onClick={() => handleOpenProductModal()}
          >
            <FaPlus /> ADD PRODUCT
          </button>
        </div>
      </div>

      {/* STATISTICS */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
          gap: "14px",
          marginBottom: "24px"
        }}
      >
        {stats.map((stat) => (
          <div
            key={stat.label}
            style={{
              ...panelStyle,
              display: "flex",
              alignItems: "center",
              gap: "14px"
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                flexShrink: 0,
                borderRadius: "50%",
                backgroundColor: `${stat.color}22`,
                color: stat.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "21px",
                fontWeight: 800
              }}
            >
              {stat.icon}
            </div>

            <div>
              <div
                style={{
                  fontSize: "11px",
                  color: "#aaa",
                  fontWeight: 700
                }}
              >
                {stat.label}
              </div>

              <div style={{ fontSize: "21px", fontWeight: 900 }}>
                {stat.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* DASHBOARD TABS */}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          borderBottom: "1px solid #333",
          marginBottom: "20px"
        }}
      >
        {["products", "brands", "orders", "coupons"].map((tab) => (
          <button
            key={tab}
            className={`admin-tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* PRODUCTS */}

      {activeTab === "products" && (
        <div style={panelStyle}>
          <h3>PRODUCT INVENTORY ({filteredProducts.length})</h3>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "18px"
            }}
          >
            <div style={{ position: "relative", flex: "1 1 200px" }}>
              <FaSearch
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "12px",
                  color: "#888"
                }}
              />

              <input
                placeholder="Search products or brands..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ ...inputStyle, paddingLeft: "36px" }}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ ...inputStyle, width: "auto" }}
            >
              <option value="All">All statuses</option>
              <option value="Available">Available</option>
              <option value="Out of Stock">Out of Stock</option>
              <option value="Hidden">Hidden</option>
            </select>
          </div>

          {filteredProducts.length === 0 ? (
            <p style={{ color: "#aaa", textAlign: "center", padding: "25px" }}>
              No matching products found.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {[
                      "Images",
                      "Product",
                      "Brand",
                      "Category",
                      "Price",
                      "Stock",
                      "Colors / Sizes",
                      "Status",
                      "Actions"
                    ].map((heading) => (
                      <th key={heading} style={thStyle}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map((prod) => (
                    <tr key={prod.id}>
                      <td style={tdStyle}>
                        <div style={{ display: "flex", gap: "5px" }}>
                          {[
                            prod.image || prod.images?.[0],
                            prod.hoverImage || prod.images?.[1]
                          ].map((src, index) => (
                            <img
                              key={index}
                              src={src}
                              alt=""
                              style={{
                                width: "42px",
                                height: "48px",
                                objectFit: "cover",
                                borderRadius: "4px"
                              }}
                            />
                          ))}
                        </div>
                      </td>

                      <td style={tdStyle}>
                        <strong>{prod.name || prod.title}</strong>

                        {prod.isTrending && (
                          <div style={{ color: "#FF6B00", fontSize: "10px" }}>
                            TRENDING
                          </div>
                        )}

                        {prod.isBestSeller && (
                          <div style={{ color: "#FFD700", fontSize: "10px" }}>
                            BEST SELLER
                          </div>
                        )}
                      </td>

                      <td style={{ ...tdStyle, color: "#FF6B00" }}>
                        {prod.brand}
                      </td>

                      <td style={tdStyle}>
                        {prod.category}
                        <br />
                        <small>{prod.subcategory}</small>
                      </td>

                      <td style={tdStyle}>
                        <strong>{money(prod.finalPrice ?? prod.price)}</strong>

                        {Number(prod.discount) > 0 && (
                          <div
                            style={{
                              color: "#888",
                              textDecoration: "line-through",
                              fontSize: "12px"
                            }}
                          >
                            {money(prod.price)}
                          </div>
                        )}
                      </td>

                      <td
                        style={{
                          ...tdStyle,
                          color:
                            Number(prod.stock) <= 10
                              ? "#FF9800"
                              : "#03A685"
                        }}
                      >
                        {prod.stock ?? "—"}
                      </td>

                      <td style={{ ...tdStyle, fontSize: "12px" }}>
                        <div>
                          Colors:{" "}
                          {Array.isArray(prod.colors)
                            ? prod.colors.join(", ")
                            : prod.colors}
                        </div>

                        <div>
                          Sizes:{" "}
                          {Array.isArray(prod.sizes)
                            ? prod.sizes.join(", ")
                            : prod.sizes}
                        </div>
                      </td>

                      <td style={tdStyle}>
                        {getStatusBadge(prod.status || "Available")}

                        <select
                          value={prod.status || "Available"}
                          disabled={busy}
                          onChange={(e) =>
                            handleStatusChange(prod.id, e.target.value)
                          }
                          style={{
                            ...inputStyle,
                            marginTop: "8px",
                            fontSize: "12px"
                          }}
                        >
                          <option>Available</option>
                          <option>Out of Stock</option>
                          <option>Hidden</option>
                        </select>
                      </td>

                      <td style={tdStyle}>
                        <button
                          className="admin-orange admin-table-button"
                          onClick={() => handleOpenProductModal(prod)}
                        >
                          <FaEdit /> Edit
                        </button>

                        <button
                          className="admin-red admin-table-button"
                          disabled={busy}
                          onClick={() => handleDeleteProduct(prod.id)}
                        >
                          <FaTrash /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* BRANDS */}

      {activeTab === "brands" && (
        <div style={{ display: "grid", gap: "16px" }}>
          <div style={panelStyle}>
            <h3>
              <FaTags style={{ color: "#FF6B00" }} /> Add New Brand
            </h3>

            <form
              onSubmit={handleAddBrandSubmit}
              style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}
            >
              <input
                placeholder="Brand name"
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                style={{ ...inputStyle, flex: "1 1 180px" }}
                required
              />

              <button
                type="submit"
                className="btn-primary"
                disabled={busy}
              >
                <FaPlus /> ADD BRAND
              </button>
            </form>
          </div>

          <div style={panelStyle}>
            <h3>EXISTING BRANDS ({brands.length})</h3>

            {brands.length === 0 && <p>No brands added yet.</p>}

            {brands.map((b) => (
              <div
                key={b.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px",
                  padding: "12px 0",
                  borderBottom: "1px solid #333"
                }}
              >
                {editingBrand?.id === b.id ? (
                  <form
                    onSubmit={handleUpdateBrandSubmit}
                    style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                  >
                    <input
                      value={editBrandNameInput}
                      onChange={(e) => setEditBrandNameInput(e.target.value)}
                      style={{ ...inputStyle, width: "auto" }}
                      required
                    />

                    <button
                      className="admin-green"
                      type="submit"
                      disabled={busy}
                    >
                      SAVE
                    </button>

                    <button
                      className="admin-cancel"
                      type="button"
                      onClick={() => setEditingBrand(null)}
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <strong>{b.brandName || b.name}</strong>
                )}

                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    className="admin-orange"
                    onClick={() => {
                      setEditingBrand(b);
                      setEditBrandNameInput(b.brandName || b.name || "");
                    }}
                  >
                    <FaEdit /> Edit
                  </button>

                  <button
                    className="admin-red"
                    disabled={busy}
                    onClick={() => handleDeleteBrand(b.id)}
                  >
                    <FaTrash /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS */}

      {activeTab === "orders" && (
        <div style={panelStyle}>
          <h3>CUSTOMER ORDERS ({orders.length})</h3>

          {orders.length === 0 ? (
            <p style={{ color: "#aaa", textAlign: "center" }}>
              No orders found.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {[
                      "Order ID",
                      "Customer",
                      "Payment",
                      "Total",
                      "Status",
                      "Update Status"
                    ].map((heading) => (
                      <th key={heading} style={thStyle}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td style={{ ...tdStyle, color: "#FF6B00" }}>
                        #{order.orderId || order.id}
                      </td>

                      <td style={tdStyle}>
                        {order.customerName || "Customer"}

                        {order.customerEmail && (
                          <div style={{ fontSize: "11px", color: "#aaa" }}>
                            {order.customerEmail}
                          </div>
                        )}
                      </td>

                      <td style={tdStyle}>
                        {order.paymentMethod || "Not specified"}
                      </td>

                      <td style={tdStyle}>
                        <strong>
                          {money(order.totalPrice ?? order.totalAmount)}
                        </strong>
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={{
                            backgroundColor: orderColor(order.status),
                            color: "#fff",
                            padding: "5px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 700
                          }}
                        >
                          {order.status || "Pending"}
                        </span>
                      </td>

                      <td style={tdStyle}>
                        <select
                          value={order.status || "Pending"}
                          disabled={updatingOrder !== null}
                          onChange={(e) =>
                            handleUpdateOrderStatus(order.id, e.target.value)
                          }
                          style={{ ...inputStyle, minWidth: "130px" }}
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>

                        {updatingOrder === order.id && (
                          <small style={{ color: "#aaa" }}>
                            Updating...
                          </small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* COUPONS */}

      {activeTab === "coupons" && (
        <div style={panelStyle}>
          <h3>STORE PROMO CODES</h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "14px"
            }}
          >
            {COUPONS.map((coupon) => (
              <div
                key={coupon.id || coupon.code}
                style={{
                  border: "2px dashed #FF6B00",
                  padding: "16px",
                  borderRadius: "8px",
                  backgroundColor: "#141414"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                  }}
                >
                  <strong style={{ color: "#FF6B00", fontSize: "18px" }}>
                    {coupon.code}
                  </strong>

                  <span className="badge-discount">ACTIVE</span>
                </div>

                <p style={{ color: "#aaa", fontSize: "13px" }}>
                  {coupon.description}
                </p>

                <small>
                  Minimum Order: {money(coupon.minOrderValue)}
                </small>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BULK IMPORT MODAL */}

      {showBulkImportModal && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!isImporting) setShowBulkImportModal(false);
          }}
        >
          <div
            className="modal-content"
            style={{
              ...panelStyle,
              maxWidth: "850px",
              width: "95%",
              maxHeight: "92vh",
              overflowY: "auto"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <h3>
                <FaLayerGroup style={{ color: "#3B82F6" }} /> Bulk Product Import
              </h3>

              <button
                className="admin-modal-close admin-icon-button"
                disabled={isImporting}
                onClick={() => setShowBulkImportModal(false)}
              >
                <FaTimes />
              </button>
            </div>

            <p style={{ color: "#aaa", fontSize: "13px" }}>
              Paste a JSON array containing product objects.
              Validate before importing.
            </p>

            <textarea
              rows={16}
              value={jsonText}
              disabled={isImporting}
              onChange={(e) => {
                setJsonText(e.target.value);
                setJsonSyntaxError("");
                setValidationResult(null);
                setImportResult(null);
                setImportProgress(null);
              }}
              placeholder='[{"name": "Product Name", "brand": "Nike"}]'
              style={{
                ...inputStyle,
                color: "#00FF66",
                fontFamily: "monospace",
                fontSize: "13px",
                resize: "vertical"
              }}
            />

            <div style={{ color: "#aaa", fontSize: "11px" }}>
              Characters: {jsonText.length.toLocaleString()}
            </div>

            {jsonSyntaxError && (
              <p style={{ color: "#FF3F6C" }} role="alert">
                {jsonSyntaxError}
              </p>
            )}

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                margin: "16px 0"
              }}
            >
              <button
                className="admin-gray"
                disabled={isImporting}
                onClick={handleClearBulkText}
              >
                <FaBroom /> Clear
              </button>

              <button
                disabled={isImporting}
                onClick={handleValidateJsonInput}
                className="admin-green"
              >
                <FaCheckDouble /> Validate JSON
              </button>

              <button
                disabled={isImporting || !jsonText.trim()}
                onClick={handleExecuteImport}
                className="admin-blue"
              >
                {isImporting ? (
                  <>
                    <FaSpinner className="spin" /> Importing...
                  </>
                ) : (
                  <>
                    <FaCheck /> Import Products
                  </>
                )}
              </button>
            </div>

            {validationResult && (
              <div style={{ ...panelStyle, marginBottom: "14px" }}>
                <h4>Validation Summary</h4>

                <p style={{ color: "#03A685" }}>
                  Valid: {validationResult.validCount}
                </p>

                <p style={{ color: "#FF3F6C" }}>
                  Invalid: {validationResult.invalidCount}
                </p>

                <p>Total: {validationResult.total}</p>

                {validationResult.invalidItems.map((item) => (
                  <p
                    key={item.index}
                    style={{ color: "#FF6B85", fontSize: "12px" }}
                  >
                    #{item.index} {item.name}: {item.errors.join("; ")}
                  </p>
                ))}
              </div>
            )}

            {importProgress && (
              <div style={{ marginBottom: "16px" }}>
                <p>
                  Uploading {importProgress.current} / {importProgress.total}
                  {" "}({importProgress.percentage}%)
                </p>

                <div
                  style={{
                    height: "10px",
                    backgroundColor: "#333",
                    borderRadius: "8px",
                    overflow: "hidden"
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${importProgress.percentage}%`,
                      backgroundColor: "#FF6B00"
                    }}
                  />
                </div>
              </div>
            )}

            {importResult && (
              <div style={panelStyle}>
                <h4 style={{ color: "#03A685" }}>
                  <FaCheckCircle /> Import Report
                </h4>

                <div style={gridStyle}>
                  <div>Total: {importResult.totalProducts}</div>
                  <div>Uploaded: {importResult.uploadedSuccessfully}</div>
                  <div>Duplicates: {importResult.duplicateCount}</div>
                  <div>Failed: {importResult.failedCount}</div>
                  <div>Time: {importResult.timeTaken}s</div>
                </div>

                {importResult.errorDetails.map((error, index) => (
                  <p
                    key={index}
                    style={{ color: "#FF9800", fontSize: "12px" }}
                  >
                    {error}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRODUCT ADD / EDIT MODAL */}

      {showProductModal && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!busy) setShowProductModal(false);
          }}
        >
          <div
            className="modal-content"
            style={{
              ...panelStyle,
              maxWidth: "650px",
              width: "95%",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px"
              }}
            >
              <h3>
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>

              <button
                className="admin-modal-close admin-icon-button"
                disabled={busy}
                onClick={() => setShowProductModal(false)}
              >
                <FaTimes />
              </button>
            </div>

            <form
              onSubmit={handleProductSubmit}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "14px"
              }}
            >
              <div>
                <label style={labelStyle}>Product Name</label>

                <input
                  value={productForm.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  style={inputStyle}
                  placeholder="Enter product name"
                  required
                />
              </div>

              <div style={gridStyle}>
                <div>
                  <label style={labelStyle}>Brand</label>

                  <select
                    value={productForm.brand}
                    onChange={(e) => updateField("brand", e.target.value)}
                    style={inputStyle}
                    required
                  >
                    {!brands.some(
                      (b) =>
                        (b.brandName || b.name) === productForm.brand
                    ) && (
                      <option value={productForm.brand}>
                        {productForm.brand}
                      </option>
                    )}

                    {brands.map((b) => (
                      <option key={b.id} value={b.brandName || b.name}>
                        {b.brandName || b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Category</label>

                  <select
                    value={productForm.category}
                    onChange={(e) => updateField("category", e.target.value)}
                    style={inputStyle}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={gridStyle}>
                <div>
                  <label style={labelStyle}>Subcategory</label>

                  <input
                    value={productForm.subcategory}
                    onChange={(e) =>
                      updateField("subcategory", e.target.value)
                    }
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>MRP Price (₹)</label>

                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) => updateField("price", e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>
              </div>

              <div style={gridStyle}>
                <div>
                  <label style={labelStyle}>Discount (%)</label>

                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={productForm.discount}
                    onChange={(e) =>
                      updateField("discount", e.target.value)
                    }
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Rating</label>

                  <input
                    type="number"
                    min="1"
                    max="5"
                    step="0.1"
                    value={productForm.rating}
                    onChange={(e) => updateField("rating", e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>
              </div>

              <div
                style={{
                  color: "#03A685",
                  fontWeight: 700,
                  fontSize: "14px"
                }}
              >
                Final Price:{" "}
                {money(
                  Math.round(
                    Number(productForm.price) *
                      (1 - Number(productForm.discount) / 100)
                  )
                )}
              </div>

              <div style={gridStyle}>
                <div>
                  <label style={labelStyle}>Colors (comma separated)</label>

                  <input
                    value={productForm.colors}
                    onChange={(e) => updateField("colors", e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Sizes (comma separated)</label>

                  <input
                    value={productForm.sizes}
                    onChange={(e) => updateField("sizes", e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "#141414",
                  padding: "14px",
                  borderRadius: "8px",
                  border: "1px solid #333"
                }}
              >
                <strong style={{ color: "#FF6B00" }}>
                  PRODUCT IMAGES
                </strong>

                <div style={{ marginTop: "12px" }}>
                  <label style={labelStyle}>Main Image URL</label>

                  <input
                    type="url"
                    value={productForm.image}
                    onChange={(e) => updateField("image", e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>

                <div style={{ marginTop: "12px" }}>
                  <label style={labelStyle}>Hover Image URL</label>

                  <input
                    type="url"
                    value={productForm.hoverImage}
                    onChange={(e) =>
                      updateField("hoverImage", e.target.value)
                    }
                    style={inputStyle}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "12px"
                  }}
                >
                  {[productForm.image, productForm.hoverImage]
                    .filter(Boolean)
                    .map((src, index) => (
                      <img
                        key={index}
                        src={src}
                        alt={`Product preview ${index + 1}`}
                        style={{
                          width: "80px",
                          height: "95px",
                          objectFit: "cover",
                          borderRadius: "6px"
                        }}
                      />
                    ))}
                </div>
              </div>

              <div style={gridStyle}>
                <div>
                  <label style={labelStyle}>Stock Quantity</label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.stock}
                    onChange={(e) => updateField("stock", e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Visibility Status</label>

                  <select
                    value={productForm.status}
                    onChange={(e) => updateField("status", e.target.value)}
                    style={inputStyle}
                  >
                    <option>Available</option>
                    <option>Out of Stock</option>
                    <option>Hidden</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "18px",
                  backgroundColor: "#141414",
                  padding: "12px",
                  borderRadius: "8px"
                }}
              >
                <label>
                  <input
                    type="checkbox"
                    checked={productForm.isTrending}
                    onChange={(e) =>
                      updateField("isTrending", e.target.checked)
                    }
                  />{" "}
                  Trending
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={productForm.isBestSeller}
                    onChange={(e) =>
                      updateField("isBestSeller", e.target.checked)
                    }
                  />{" "}
                  Best Seller
                </label>
              </div>

              <div>
                <label style={labelStyle}>Product Description</label>

                <textarea
                  rows={4}
                  value={productForm.description}
                  onChange={(e) =>
                    updateField("description", e.target.value)
                  }
                  style={inputStyle}
                  placeholder="Enter product description"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-primary"
                style={{ width: "100%", padding: "14px" }}
              >
                {busy ? (
                  <>
                    <FaSpinner className="spin" /> Saving...
                  </>
                ) : (
                  <>
                    <FaCheck /> SAVE PRODUCT
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
