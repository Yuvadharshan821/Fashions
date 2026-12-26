import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef
} from 'react';

import { useAuth } from './AuthContext';
import { calculateGST } from '../utils/formatters';
import { toast } from 'react-toastify';

const CartContext = createContext();

const safeNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const safeQuantity = (value) => {
  const quantity = Number(value);
  return Number.isFinite(quantity) && quantity > 0
    ? Math.floor(quantity)
    : 1;
};

const normalizeItem = (item) => {
  if (!item?.product?.id) return null;

  return {
    ...item,
    selectedSize: item.selectedSize || 'Free Size',
    selectedColor: item.selectedColor || 'Standard',
    quantity: safeQuantity(item.quantity)
  };
};

const normalizeItems = (items) => {
  if (!Array.isArray(items)) return [];

  return items.map(normalizeItem).filter(Boolean);
};

const isSameItem = (item, productId, size, color) =>
  item.product.id === productId &&
  item.selectedSize === size &&
  item.selectedColor === color;

export const CartProvider = ({ children }) => {
  const {
    currentUser,
    userProfile,
    updateUserProfileData,
    openAuthModal
  } = useAuth();

  const [cartItems, setCartItems] = useState([]);

  const [savedForLater, setSavedForLater] = useState(() => {
    try {
      const saved = localStorage.getItem('myntra_saved_later');
      return normalizeItems(saved ? JSON.parse(saved) : []);
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [loadedUserId, setLoadedUserId] = useState(null);

  const initializedUser = useRef(null);
  const lastSavedCart = useRef(null);

  // Load cart only after the user profile is available.
  useEffect(() => {
    if (!currentUser) {
      initializedUser.current = null;
      lastSavedCart.current = null;

      setLoadedUserId(null);
      setCartItems([]);
      setAppliedCoupon(null);
      return;
    }

    if (!userProfile) return;

    if (
      userProfile.uid &&
      userProfile.uid !== currentUser.uid
    ) {
      return;
    }

    if (initializedUser.current === currentUser.uid) return;

    const loadedCart = normalizeItems(userProfile.cart);

    initializedUser.current = currentUser.uid;
    lastSavedCart.current = JSON.stringify(loadedCart);

    setCartItems(loadedCart);
    setLoadedUserId(currentUser.uid);
  }, [currentUser, userProfile]);

  // Save cart only after initial loading is complete.
  useEffect(() => {
    if (!currentUser || loadedUserId !== currentUser.uid) {
      return;
    }

    const serializedCart = JSON.stringify(cartItems);

    if (serializedCart === lastSavedCart.current) return;

    lastSavedCart.current = serializedCart;

    localStorage.setItem(
      `user_cart_${currentUser.uid}`,
      serializedCart
    );

    updateUserProfileData({ cart: cartItems });
  }, [cartItems, currentUser, loadedUserId, updateUserProfileData]);

  // Persist saved-for-later items.
  useEffect(() => {
    localStorage.setItem(
      'myntra_saved_later',
      JSON.stringify(savedForLater)
    );
  }, [savedForLater]);

  // Add product to cart.
  const addToCart = (
    product,
    selectedSize = null,
    selectedColor = null,
    quantity = 1
  ) => {
    if (!currentUser) {
      toast.warn('Please log in to add items to your Bag!');
      openAuthModal();
      return false;
    }

    if (!product?.id) return false;

    if (loadedUserId !== currentUser.uid) {
      toast.info('Your bag is loading. Please try again.');
      return false;
    }

    const size =
      selectedSize || product.sizes?.[0] || 'Free Size';

    const color =
      selectedColor || product.colors?.[0] || 'Standard';

    const qty = safeQuantity(quantity);

    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) =>
        isSameItem(item, product.id, size, color)
      );

      if (existingIndex !== -1) {
        return prev.map((item, index) =>
          index === existingIndex
            ? {
                ...item,
                quantity: safeQuantity(item.quantity) + qty
              }
            : item
        );
      }

      return [
        ...prev,
        {
          product,
          selectedSize: size,
          selectedColor: color,
          quantity: qty
        }
      ];
    });

    toast.success(
      `Added ${product.name || product.title || 'Product'} to Bag!`
    );

    return true;
  };

  // Remove product from cart.
  const removeFromCart = (productId, size, color) => {
    if (!currentUser) {
      openAuthModal();
      return;
    }

    setCartItems((prev) =>
      prev.filter(
        (item) => !isSameItem(item, productId, size, color)
      )
    );

    toast.info('Item removed from Bag');
  };

  // Update product quantity.
  const updateQuantity = (
    productId,
    size,
    color,
    newQuantity
  ) => {
    if (!currentUser) {
      openAuthModal();
      return;
    }

    const qty = Number(newQuantity);

    if (!Number.isFinite(qty)) return;

    if (qty <= 0) {
      removeFromCart(productId, size, color);
      return;
    }

    setCartItems((prev) =>
      prev.map((item) =>
        isSameItem(item, productId, size, color)
          ? { ...item, quantity: safeQuantity(qty) }
          : item
      )
    );
  };

  // Move cart item to Save For Later.
  const moveToSaveForLater = (cartItem) => {
    if (!currentUser) {
      openAuthModal();
      return;
    }

    const item = normalizeItem(cartItem);
    if (!item) return;

    setCartItems((prev) =>
      prev.filter(
        (i) =>
          !isSameItem(
            i,
            item.product.id,
            item.selectedSize,
            item.selectedColor
          )
      )
    );

    setSavedForLater((prev) => {
      const exists = prev.some((i) =>
        isSameItem(
          i,
          item.product.id,
          item.selectedSize,
          item.selectedColor
        )
      );

      return exists ? prev : [...prev, item];
    });

    toast.info('Moved item to Save For Later');
  };

  // Move saved item back to cart.
  const moveFromSaveForLaterToCart = (item) => {
    if (!currentUser) {
      openAuthModal();
      return;
    }

    const success = addToCart(
      item.product,
      item.selectedSize,
      item.selectedColor,
      item.quantity
    );

    if (!success) return;

    setSavedForLater((prev) =>
      prev.filter(
        (i) =>
          !isSameItem(
            i,
            item.product.id,
            item.selectedSize,
            item.selectedColor
          )
      )
    );
  };

  // Clear cart after successful checkout.
  const clearCart = () => {
    setCartItems([]);
    setAppliedCoupon(null);

    if (currentUser) {
      localStorage.removeItem(`user_cart_${currentUser.uid}`);
    }
  };

  // Price calculations.
  const totalMRP = cartItems.reduce((acc, item) => {
    const price = safeNumber(item.product.price);
    return acc + price * safeQuantity(item.quantity);
  }, 0);

  const totalFinalPrice = cartItems.reduce((acc, item) => {
    const price = safeNumber(item.product.price);

    const finalPrice = safeNumber(
      item.product.finalPrice ?? price,
      price
    );

    return acc + finalPrice * safeQuantity(item.quantity);
  }, 0);

  const discountOnMRP = Math.max(
    0,
    totalMRP - totalFinalPrice
  );

  // Apply coupon.
  const applyCouponCode = (coupon) => {
    if (!coupon) return false;

    const minimum = safeNumber(coupon.minOrderValue);

    if (totalMRP < minimum) {
      toast.error(
        `Coupon valid on minimum order value of ₹${minimum}`
      );
      return false;
    }

    setAppliedCoupon(coupon);
    toast.success(`Coupon ${coupon.code} applied successfully!`);
    return true;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    toast.info('Coupon removed');
  };

  let couponDiscount = 0;

  if (appliedCoupon) {
    if (safeNumber(appliedCoupon.discountPercent) > 0) {
      couponDiscount = Math.round(
        totalFinalPrice *
          safeNumber(appliedCoupon.discountPercent) / 100
      );
    } else if (safeNumber(appliedCoupon.flatDiscount) > 0) {
      couponDiscount = safeNumber(appliedCoupon.flatDiscount);
    }
  }

  couponDiscount = Math.min(
    totalFinalPrice,
    Math.max(0, couponDiscount)
  );

  const subtotalAfterCoupon = Math.max(
    0,
    totalFinalPrice - couponDiscount
  );

  const gstAmount = safeNumber(
    calculateGST(subtotalAfterCoupon)
  );

  const shippingCharge =
    cartItems.length === 0 || subtotalAfterCoupon > 999
      ? 0
      : 99;

  const grandTotal =
    subtotalAfterCoupon + gstAmount + shippingCharge;

  const totalItemsCount = cartItems.reduce(
    (acc, item) => acc + safeQuantity(item.quantity),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        savedForLater,
        appliedCoupon,
        totalMRP,
        totalFinalPrice,
        discountOnMRP,
        couponDiscount,
        gstAmount,
        shippingCharge,
        grandTotal,
        totalItemsCount,
        addToCart,
        removeFromCart,
        updateQuantity,
        moveToSaveForLater,
        moveFromSaveForLaterToCart,
        clearCart,
        applyCouponCode,
        removeCoupon
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);