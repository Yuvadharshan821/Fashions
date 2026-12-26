
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  deleteDoc,
  query,
  where,
  onSnapshot,
  writeBatch,
  orderBy,
  limit
} from "firebase/firestore";

import {
  ref,
  uploadBytes,
  getDownloadURL
} from "firebase/storage";

import { db, storage } from "./firebase.config";

import {
  INITIAL_PRODUCTS,
  CATEGORIES,
  BRANDS,
  COUPONS,
  BANNERS,
  REVIEWS
} from "../utils/seedData";

// ==================== TIMEOUT ====================

const withTimeout = (promise, ms = 2000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Firestore timeout")),
        ms
      )
    )
  ]);
};

// ==================== USER PROFILE ====================

export const getUserProfile = async (uid) => {
  try {
    const userRef = doc(db, "users", uid);

    const snap = await withTimeout(getDoc(userRef));

    if (snap.exists()) {
      return snap.data();
    }

    return null;
  } catch (error) {
    console.warn("User profile fetch note:", error.message);
    return null;
  }
};

export const createOrUpdateUserDoc = async (
  user,
  additionalData = {}
) => {
  if (!user) return;

  try {
    const userRef = doc(db, "users", user.uid);
    const snap = await withTimeout(getDoc(userRef));

    if (!snap.exists()) {
      const newUser = {
        uid: user.uid,
        name:
          user.displayName ||
          additionalData.name ||
          user.email?.split("@")[0] ||
          "Shopper",
        email: user.email || "",
        phone: user.phoneNumber || additionalData.phone || "",
        photoURL:
          user.photoURL ||
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
        role:
          additionalData.email === "admin@gmail.com" ||
          additionalData.role === "admin"
            ? "admin"
            : "user",
        wishlist: [],
        cart: [],
        orders: [],
        addresses: [],
        createdAt: new Date().toISOString()
      };

      await setDoc(userRef, newUser);
      return newUser;
    }

    if (Object.keys(additionalData).length > 0) {
      await updateDoc(userRef, additionalData);
    }

    return snap.data();
  } catch (err) {
    console.warn("User document note:", err.message);

    return {
      uid: user.uid,
      name: user.displayName || additionalData.name || "Shopper",
      email: user.email || "",
      role: "user"
    };
  }
};

// ==================== SEED DATABASE ====================

export const seedDatabaseIfEmpty = async () => {
  try {
    const productsRef = collection(db, "products");
    const snap = await withTimeout(getDocs(productsRef), 1500);

    if (snap.empty) {
      console.log("Seeding initial products...");

      for (const prod of INITIAL_PRODUCTS) {
        const docRef = doc(db, "products", prod.id);

        const item = {
          id: prod.id,
          name: prod.name || prod.title,
          brand: prod.brand || "Roadster",
          category: prod.category,
          price: Number(prod.price),
          rating: Number(prod.rating) || 4.5,
          description: prod.description || "",
          image: prod.image || prod.images?.[0] || "",
          status: prod.status || "Available",
          createdAt: prod.createdAt || new Date().toISOString()
        };

        await setDoc(docRef, item);
      }

      console.log("Product seeding completed!");
    }

    const defaultBrandNames = [
      "Nike",
      "Puma",
      "Roadster",
      "DressBerry",
      "Fossil",
      "Sony",
      "Levi's",
      "MAC",
      "Hopscotch",
      "Home Centre",
      "Adidas"
    ];

    const brandsRef = collection(db, "brands");
    const brandsSnap = await withTimeout(getDocs(brandsRef), 1500);

    const existingNames = brandsSnap.docs.map(
      d => d.data().brandName || d.data().name
    );

    for (const bName of defaultBrandNames) {
      if (!existingNames.includes(bName)) {
        const bDoc = doc(collection(db, "brands"));

        await setDoc(bDoc, {
          id: bDoc.id,
          brandName: bName,
          createdAt: new Date().toISOString()
        });
      }
    }

    const reviewsRef = collection(db, "reviews");
    const reviewsSnap = await withTimeout(getDocs(reviewsRef), 1500);

    if (reviewsSnap.empty) {
      for (const rev of REVIEWS) {
        const rDoc = doc(collection(db, "reviews"));

        await setDoc(rDoc, {
          id: rDoc.id,
          uid: "seed-user",
          userName: rev.user,
          rating: Number(rev.rating),
          review: rev.comment,
          createdAt: new Date(
            Date.now() -
            Math.floor(Math.random() * 7) * 86400000
          ).toISOString()
        });
      }
    }
  } catch (err) {
    console.warn("Firestore seed note:", err.message);
  }
};

// ==================== REVIEWS ====================

export const subscribeToReviewsDB = (
  onUpdate,
  limitCount = null
) => {
  try {
    const reviewsRef = collection(db, "reviews");

    let q = query(reviewsRef, orderBy("createdAt", "desc"));

    if (limitCount) {
      q = query(
        reviewsRef,
        orderBy("createdAt", "desc"),
        limit(limitCount)
      );
    }

    return onSnapshot(
      q,
      snapshot => {
        const list = snapshot.docs.map(document => {
          const data = document.data();

          return {
            id: document.id,
            uid: data.uid || "guest",
            userName: data.userName || data.user || "Customer",
            rating: Number(data.rating) || 5,
            review: data.review || data.comment || "",
            createdAt: data.createdAt || new Date().toISOString()
          };
        });

        onUpdate(list);
      },
      error => {
        console.warn("Reviews listener:", error.message);
        onUpdate([]);
      }
    );
  } catch (err) {
    console.warn("Reviews listener error:", err.message);
    onUpdate([]);
    return () => {};
  }
};

export const addReviewToDB = async ({
  uid,
  userName,
  rating,
  review
}) => {
  try {
    const reviewRef = doc(collection(db, "reviews"));

    const reviewObj = {
      id: reviewRef.id,
      uid: uid || "anonymous",
      userName: userName.trim(),
      rating: Number(rating),
      review: review.trim(),
      createdAt: new Date().toISOString()
    };

    await setDoc(reviewRef, reviewObj);
    return reviewObj;
  } catch (err) {
    console.error("Error adding review:", err);
    throw err;
  }
};

// ==================== BRANDS ====================

export const subscribeToBrandsDB = (onUpdate) => {
  try {
    return onSnapshot(
      collection(db, "brands"),
      snapshot => {
        const list = snapshot.docs.map(document => {
          const data = document.data();

          return {
            id: document.id,
            brandName: data.brandName || data.name || "Brand",
            createdAt: data.createdAt || new Date().toISOString()
          };
        });

        onUpdate(list);
      },
      error => {
        console.warn("Brands listener:", error.message);
        onUpdate([]);
      }
    );
  } catch (err) {
    console.warn("Brands listener error:", err.message);
    onUpdate([]);
    return () => {};
  }
};

export const addBrandToDB = async (brandName) => {
  try {
    const brandRef = doc(collection(db, "brands"));

    const brandData = {
      id: brandRef.id,
      brandName: brandName.trim(),
      createdAt: new Date().toISOString()
    };

    await setDoc(brandRef, brandData);
    return brandData;
  } catch (err) {
    console.error("Error adding brand:", err);
    throw err;
  }
};

export const updateBrandInDB = async (
  brandId,
  newBrandName
) => {
  try {
    await updateDoc(doc(db, "brands", brandId), {
      brandName: newBrandName.trim(),
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error("Error updating brand:", err);
    throw err;
  }
};

export const deleteBrandFromDB = async (brandId) => {
  try {
    await deleteDoc(doc(db, "brands", brandId));
  } catch (err) {
    console.error("Error deleting brand:", err);
    throw err;
  }
};

// ==================== PRODUCTS ====================

export const subscribeToProductsDB = (onUpdate) => {
  try {
    return onSnapshot(
      collection(db, "products"),
      snapshot => {
        const prods = snapshot.docs.map(document => {
          const data = document.data();

          const priceNum = Number(data.price) || 0;
          const discountNum = Number(data.discount) || 0;

          const computedFinalPrice =
            data.finalPrice ||
            (discountNum > 0
              ? Math.round(priceNum - priceNum * discountNum / 100)
              : priceNum);

          return {
            id: document.id,
            name: data.name || data.title || "Product",
            title: data.name || data.title || "Product",
            brand: data.brand || "Roadster",
            category: data.category || "General",
            subcategory: data.subcategory || "Casual",
            price: priceNum,
            discount: discountNum,
            finalPrice: computedFinalPrice,
            rating: Number(data.rating) || 4.5,
            reviewsCount: data.reviewsCount || 0,
            description: data.description || "",
            image: data.image || data.images?.[0] || "",
            hoverImage: data.hoverImage || data.images?.[1] || "",
            images: data.images || [data.image || ""],
            status: data.status || "Available",

            sizes: Array.isArray(data.sizes)
              ? data.sizes
              : typeof data.sizes === "string"
                ? data.sizes.split(",").map(s => s.trim())
                : ["S", "M", "L", "XL"],

            colors: Array.isArray(data.colors)
              ? data.colors
              : typeof data.colors === "string"
                ? data.colors.split(",").map(c => c.trim())
                : ["Standard"],

            stock: Number(data.stock) || 50,
            isTrending: Boolean(data.isTrending),
            isBestSeller: Boolean(data.isBestSeller),
            createdAt: data.createdAt || new Date().toISOString()
          };
        });

        onUpdate(prods);
      },
      error => {
        console.warn("Products listener:", error.message);
        onUpdate([]);
      }
    );
  } catch (err) {
    console.warn("Products listener error:", err.message);
    onUpdate([]);
    return () => {};
  }
};

export const addProductToDB = async (productData) => {
  try {
    const newDocRef = doc(collection(db, "products"));

    const priceNum = Number(productData.price) || 0;
    const discountNum = Number(productData.discount) || 0;

    const computedFinal =
      productData.finalPrice ||
      (discountNum > 0
        ? Math.round(priceNum - priceNum * discountNum / 100)
        : priceNum);

    const primaryImg =
      productData.image ||
      productData.images?.[0] ||
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80";

    const hoverImg =
      productData.hoverImage ||
      productData.images?.[1] ||
      primaryImg;

    const product = {
      id: newDocRef.id,
      name: productData.name || productData.title,
      title: productData.name || productData.title,
      brand: productData.brand || "Roadster",
      category: productData.category || "Men",
      subcategory: productData.subcategory || "Casual",
      price: priceNum,
      discount: discountNum,
      finalPrice: computedFinal,
      rating: Number(productData.rating) || 4.5,
      description: productData.description || "",
      image: primaryImg,
      hoverImage: hoverImg,
      images: [primaryImg, hoverImg],

      colors: Array.isArray(productData.colors)
        ? productData.colors
        : productData.colors
          ? String(productData.colors).split(",").map(s => s.trim())
          : ["Standard"],

      sizes: Array.isArray(productData.sizes)
        ? productData.sizes
        : productData.sizes
          ? String(productData.sizes).split(",").map(s => s.trim())
          : ["S", "M", "L", "XL"],

      stock: Number(productData.stock ?? 10),
      status: productData.status || "Available",
      isTrending: Boolean(productData.isTrending),
      isBestSeller: Boolean(productData.isBestSeller),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await setDoc(newDocRef, product);
    return product;
  } catch (err) {
    console.error("Error adding product:", err);
    throw err;
  }
};

// ==================== PRODUCT VALIDATION ====================

export const validateProductItem = (item, itemIndex) => {
  const errors = [];

  const requiredFields = [
    "name",
    "brand",
    "category",
    "subcategory",
    "price",
    "image",
    "hoverImage",
    "stock",
    "status"
  ];

  requiredFields.forEach(field => {
    if (
      item[field] === undefined ||
      item[field] === null ||
      item[field] === ""
    ) {
      errors.push(`Missing required field '${field}'`);
    }
  });

  const priceNum = Number(item.price);

  if (isNaN(priceNum) || priceNum <= 0) {
    errors.push(`Price must be > 0 (got ${item.price})`);
  }

  const stockNum = Number(item.stock);

  if (isNaN(stockNum) || stockNum < 0) {
    errors.push(`Stock must be >= 0 (got ${item.stock})`);
  }

  if (
    item.rating !== undefined &&
    item.rating !== null &&
    item.rating !== ""
  ) {
    const ratingNum = Number(item.rating);

    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      errors.push(`Rating must be between 1 and 5`);
    }
  }

  if (
    item.discount !== undefined &&
    item.discount !== null &&
    item.discount !== ""
  ) {
    const discountNum = Number(item.discount);

    if (isNaN(discountNum) || discountNum < 0 || discountNum > 100) {
      errors.push(`Discount must be between 0 and 100`);
    }
  }

  const isUrl = str =>
    typeof str === "string" &&
    (str.startsWith("http://") || str.startsWith("https://"));

  if (item.image && !isUrl(item.image)) {
    errors.push("image must be a valid HTTP/HTTPS URL");
  }

  if (item.hoverImage && !isUrl(item.hoverImage)) {
    errors.push("hoverImage must be a valid HTTP/HTTPS URL");
  }

  return {
    isValid: errors.length === 0,
    errors,
    itemIndex,
    name: item.name || `Item #${itemIndex}`
  };
};

// ==================== BULK PRODUCT IMPORT ====================

export const executeBulkProductImport = async (
  validItems,
  onProgress
) => {
  const startTime = Date.now();

  let uploadedCount = 0;
  let skippedDuplicateCount = 0;
  let failedCount = 0;

  const errorDetails = [];

  const existingProductsSnap = await getDocs(
    collection(db, "products")
  );

  const existingProducts = existingProductsSnap.docs.map(
    d => d.data()
  );

  const existingBrandsSnap = await getDocs(
    collection(db, "brands")
  );

  const existingBrandNames = new Set(
    existingBrandsSnap.docs.map(d =>
      (d.data().brandName || d.data().name || "").toLowerCase()
    )
  );

  const newlyCreatedBrands = new Set();
  const total = validItems.length;
  const CHUNK_SIZE = 400;

  for (let c = 0; c < validItems.length; c += CHUNK_SIZE) {
    const chunk = validItems.slice(c, c + CHUNK_SIZE);
    const batch = writeBatch(db);
    let itemsInBatch = 0;

    for (let i = 0; i < chunk.length; i++) {
      const rawItem = chunk[i];
      const overallIndex = c + i + 1;

      const itemName = (rawItem.name || "").trim();
      const itemBrand = (rawItem.brand || "").trim();

      const isDuplicate = existingProducts.some(p =>
        (p.name || p.title || "").trim().toLowerCase() ===
          itemName.toLowerCase() &&
        (p.brand || "").trim().toLowerCase() ===
          itemBrand.toLowerCase()
      );

      if (isDuplicate) {
        skippedDuplicateCount++;

        errorDetails.push(
          `Item #${overallIndex} ("${itemName}" by ${itemBrand}): Duplicate product skipped.`
        );
      } else {
        if (
          itemBrand &&
          !existingBrandNames.has(itemBrand.toLowerCase()) &&
          !newlyCreatedBrands.has(itemBrand.toLowerCase())
        ) {
          const brandDocRef = doc(collection(db, "brands"));

          batch.set(brandDocRef, {
            id: brandDocRef.id,
            brandName: itemBrand,
            createdAt: new Date().toISOString()
          });

          newlyCreatedBrands.add(itemBrand.toLowerCase());
          existingBrandNames.add(itemBrand.toLowerCase());
        }

        const priceNum = Number(rawItem.price) || 0;
        const discountNum = Number(rawItem.discount) || 0;

        const finalPrice = Math.round(
          priceNum - priceNum * discountNum / 100
        );

        const colorsArr = Array.isArray(rawItem.colors)
          ? rawItem.colors
          : typeof rawItem.colors === "string"
            ? rawItem.colors.split(",").map(s => s.trim()).filter(Boolean)
            : ["Standard"];

        const sizesArr = Array.isArray(rawItem.sizes)
          ? rawItem.sizes
          : typeof rawItem.sizes === "string"
            ? rawItem.sizes.split(",").map(s => s.trim()).filter(Boolean)
            : ["S", "M", "L", "XL"];

        const productDocRef = doc(collection(db, "products"));

        const productObj = {
          id: productDocRef.id,
          name: itemName,
          title: itemName,
          brand: itemBrand,
          category: rawItem.category,
          subcategory: rawItem.subcategory || "General",
          price: priceNum,
          discount: discountNum,
          finalPrice,
          rating: Number(rawItem.rating) || 4,
          description: rawItem.description || "",
          image: rawItem.image,
          hoverImage: rawItem.hoverImage || rawItem.image,
          images: [
            rawItem.image,
            rawItem.hoverImage || rawItem.image
          ],
          colors: colorsArr,
          sizes: sizesArr,
          stock: Number(rawItem.stock ?? 10),
          status: rawItem.status || "Available",
          isTrending: Boolean(rawItem.isTrending),
          isBestSeller: Boolean(rawItem.isBestSeller),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        batch.set(productDocRef, productObj);
        itemsInBatch++;

        existingProducts.push(productObj);
      }

      if (typeof onProgress === "function") {
        onProgress({
          current: overallIndex,
          total,
          percentage: Math.round(overallIndex / total * 100),
          uploadedCount,
          skippedDuplicateCount,
          failedCount
        });
      }
    }

    if (itemsInBatch > 0) {
      await batch.commit();
      uploadedCount += itemsInBatch;
    }
  }

  return {
    total,
    uploadedCount,
    skippedDuplicateCount,
    failedCount,
    timeTakenSeconds: ((Date.now() - startTime) / 1000).toFixed(2),
    errorDetails
  };
};

// ==================== UPDATE PRODUCT ====================

export const updateProductInDB = async (
  productId,
  updatedFields
) => {
  try {
    const productRef = doc(db, "products", productId);

    const updates = {
      ...updatedFields,
      updatedAt: new Date().toISOString()
    };

    if (typeof updates.colors === "string") {
      updates.colors = updates.colors.split(",").map(c => c.trim());
    }

    if (typeof updates.sizes === "string") {
      updates.sizes = updates.sizes.split(",").map(s => s.trim());
    }

    if (
      updates.price !== undefined ||
      updates.discount !== undefined
    ) {
      const snap = await getDoc(productRef);
      const existing = snap.exists() ? snap.data() : {};

      const priceNum = Number(updates.price ?? existing.price ?? 0);
      const discountNum = Number(
        updates.discount ?? existing.discount ?? 0
      );

      updates.finalPrice = Math.round(
        priceNum - priceNum * discountNum / 100
      );
    }

    if (updates.image || updates.hoverImage) {
      const snap = await getDoc(productRef);
      const existing = snap.exists() ? snap.data() : {};

      const mainImg = updates.image || existing.image || "";
      const hvrImg =
        updates.hoverImage || existing.hoverImage || mainImg;

      updates.image = mainImg;
      updates.hoverImage = hvrImg;
      updates.images = [mainImg, hvrImg];
    }

    await updateDoc(productRef, updates);
  } catch (err) {
    console.error("Error updating product:", err);
    throw err;
  }
};

export const deleteProductFromDB = async (productId) => {
  try {
    await deleteDoc(doc(db, "products", productId));
  } catch (err) {
    console.error("Error deleting product:", err);
    throw err;
  }
};

// ==================== ORDERS API ====================

// Create and permanently store a new order
export const createOrderInDB = async (orderData) => {
  try {
    if (!orderData.userId || orderData.userId === "guest-user") {
      throw new Error("Please login before placing an order.");
    }

    const orderRef = doc(collection(db, "orders"));
    const now = new Date().toISOString();

    const order = {
      id: orderRef.id,
      orderId: orderData.orderId || orderRef.id,

      // Important: required for user order history
      userId: orderData.userId,

      customerName: orderData.customerName || "Customer",
      customerEmail: orderData.customerEmail || "",

      products: orderData.products || orderData.items || [],

      totalPrice: Number(
        orderData.totalPrice ?? orderData.totalAmount ?? 0
      ),

      paymentMethod: orderData.paymentMethod || "UPI Payment",
      shippingAddress: orderData.shippingAddress || {},
      orderTime: orderData.orderTime || now,
      createdAt: orderData.createdAt || now,
      status: orderData.status || "Pending"
    };

    await setDoc(orderRef, order);

    console.log("Order saved successfully:", order.orderId);

    return order;
  } catch (err) {
    console.error("Error placing order:", err);
    throw err;
  }
};

// Fetch only the logged-in user's orders
export const fetchUserOrders = async (uid) => {
  try {
    if (!uid) return [];

    const q = query(
      collection(db, "orders"),
      where("userId", "==", uid)
    );

    const snap = await getDocs(q);

    return snap.docs
      .map(document => ({
        ...document.data(),
        id: document.id
      }))
      .sort((a, b) =>
        new Date(b.createdAt || b.orderTime) -
        new Date(a.createdAt || a.orderTime)
      );
  } catch (err) {
    console.error("Error fetching user orders:", err);
    throw err;
  }
};

// Fetch all orders for admin
export const fetchAllOrdersAdmin = async () => {
  try {
    const snap = await getDocs(collection(db, "orders"));

    return snap.docs.map(document => ({
      ...document.data(),
      id: document.id
    }));
  } catch (err) {
    console.error("Error fetching admin orders:", err);
    throw err;
  }
};

// Update order status
export const updateOrderStatusInDB = async (
  orderId,
  newStatus
) => {
  try {
    const orderRef = doc(db, "orders", orderId);

    await updateDoc(orderRef, {
      status: newStatus,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error("Error updating order status:", err);
    throw err;
  }
};

// Real-time admin orders listener
export const subscribeToOrdersDB = (onUpdate) => {
  try {
    return onSnapshot(
      collection(db, "orders"),
      snapshot => {
        const orders = snapshot.docs.map(document => {
          const data = document.data();

          return {
            id: document.id,
            orderId: data.orderId || document.id,
            userId: data.userId || "",
            customerName: data.customerName || "Customer",
            customerEmail: data.customerEmail || "",
            products: data.products || data.items || [],
            items: data.products || data.items || [],
            totalPrice: Number(
              data.totalPrice ?? data.totalAmount ?? 0
            ),
            totalAmount: Number(
              data.totalPrice ?? data.totalAmount ?? 0
            ),
            paymentMethod: data.paymentMethod || "UPI Payment",
            orderTime:
              data.orderTime || data.createdAt || "",
            createdAt:
              data.createdAt || data.orderTime || "",
            status: data.status || "Pending",
            shippingAddress: data.shippingAddress || {}
          };
        });

        onUpdate(orders);
      },
      error => {
        console.warn("Orders listener:", error.message);
        onUpdate([]);
      }
    );
  } catch (err) {
    console.warn("Orders listener error:", err.message);
    onUpdate([]);
    return () => {};
  }
};

// ==================== USERS COUNT ====================

export const subscribeToUsersCountDB = (onUpdate) => {
  try {
    return onSnapshot(
      collection(db, "users"),
      snapshot => {
        onUpdate(snapshot.size || 0);
      },
      error => {
        console.warn("Users listener:", error.message);
        onUpdate(0);
      }
    );
  } catch (err) {
    console.warn("Users listener error:", err.message);
    onUpdate(0);
    return () => {};
  }
};

// ==================== STORAGE UPLOAD ====================

export const uploadImageToStorage = async (
  file,
  folder = "products"
) => {
  if (!file) return null;

  try {
    const fileRef = ref(
      storage,
      `${folder}/${Date.now()}_${file.name}`
    );

    await uploadBytes(fileRef, file);

    return await getDownloadURL(fileRef);
  } catch (err) {
    console.warn("Storage upload fallback:", err);
    return URL.createObjectURL(file);
  }
};
