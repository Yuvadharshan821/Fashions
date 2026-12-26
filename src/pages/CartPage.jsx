import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Breadcrumbs from '../components/common/Breadcrumbs';
import { COUPONS } from '../utils/seedData';

import {
  FaShoppingBag,
  FaTrash,
  FaTag,
  FaArrowRight,
  FaBookmark,
  FaShieldAlt,
  FaPlus,
  FaMinus,
  FaTimes,
  FaLock
} from 'react-icons/fa';

import './CartPage.css';

const formatPrice = (value) => {
  const amount = Number(value);

  return `₹${(
    Number.isFinite(amount) ? amount : 0
  ).toLocaleString('en-IN')}`;
};

const CartPage = () => {
  const navigate = useNavigate();

  const { currentUser, openAuthModal } = useAuth();

  const {
    cartItems,
    savedForLater,
    appliedCoupon,
    totalMRP,
    discountOnMRP,
    couponDiscount,
    gstAmount,
    shippingCharge,
    grandTotal,
    totalItemsCount,
    removeFromCart,
    updateQuantity,
    moveToSaveForLater,
    moveFromSaveForLaterToCart,
    applyCouponCode,
    removeCoupon
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = (e) => {
    e.preventDefault();

    const found = COUPONS.find(
      (coupon) =>
        coupon.code.toUpperCase() ===
        couponInput.trim().toUpperCase()
    );

    if (!found) {
      setCouponError('Invalid coupon code.');
      return;
    }

    const success = applyCouponCode(found);

    if (success) {
      setCouponInput('');
      setCouponError('');
    } else {
      setCouponError('Minimum order value not reached.');
    }
  };

  // Guest View
  if (!currentUser) {
    return (
      <div className="container cart-empty">
        <div className="cart-empty-icon">
          <FaLock />
        </div>

        <h2>PLEASE LOG IN TO VIEW YOUR BAG</h2>

        <p>
          Login to sync your saved items, view your
          shopping bag, and enjoy quick checkout.
        </p>

        <button
          onClick={openAuthModal}
          className="btn-primary"
        >
          LOG IN / SIGN UP
        </button>
      </div>
    );
  }

  // Empty Bag View
  if (
    cartItems.length === 0 &&
    savedForLater.length === 0
  ) {
    return (
      <div className="container cart-empty">
        <div className="cart-empty-icon">
          <FaShoppingBag />
        </div>

        <h2>Hey, your bag is empty!</h2>

        <p>
          There is nothing in your bag.
          Let's add some fashion items!
        </p>

        <Link to="/category/men" className="btn-primary">
          EXPLORE CATALOG
        </Link>
      </div>
    );
  }

  return (
    <div className="container cart-page">
      <Breadcrumbs />

      <h1 className="cart-heading">
        SHOPPING BAG
        <span>({totalItemsCount} items)</span>
      </h1>

      <div className="cart-layout">

        {/* LEFT COLUMN */}
        <div className="cart-left">

          {/* Cart Items */}
          <div className="cart-items-list">
            {cartItems.map((item) => (
              <div
                key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}`}
                className="cart-item-card"
              >
                <Link
                  to={`/product/${item.product.id}`}
                  className="cart-item-image"
                >
                  <img
                    src={
                      item.product.image ||
                      item.product.images?.[0]
                    }
                    alt={
                      item.product.name ||
                      item.product.title ||
                      'Product'
                    }
                  />
                </Link>

                <div className="cart-item-details">
                  <div className="cart-brand">
                    {item.product.brand}
                  </div>

                  <Link
                    to={`/product/${item.product.id}`}
                    className="cart-product-name"
                  >
                    {item.product.name ||
                      item.product.title}
                  </Link>

                  <div className="cart-variant">
                    <span>
                      Size: <strong>{item.selectedSize}</strong>
                    </span>

                    <span>
                      Color: <strong>{item.selectedColor}</strong>
                    </span>
                  </div>

                  <div className="cart-item-bottom">

                    {/* Quantity */}
                    <div className="cart-quantity">
                      <button
                        aria-label="Decrease quantity"
                        onClick={() =>
                          updateQuantity(
                            item.product.id,
                            item.selectedSize,
                            item.selectedColor,
                            Number(item.quantity) - 1
                          )
                        }
                      >
                        <FaMinus />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        aria-label="Increase quantity"
                        onClick={() =>
                          updateQuantity(
                            item.product.id,
                            item.selectedSize,
                            item.selectedColor,
                            Number(item.quantity) + 1
                          )
                        }
                      >
                        <FaPlus />
                      </button>
                    </div>

                    {/* Price */}
                    <div className="cart-item-price">
                      <strong>
                        {formatPrice(
                          Number(
                            item.product.finalPrice ??
                            item.product.price
                          ) * Number(item.quantity)
                        )}
                      </strong>

                      {Number(item.product.discount) > 0 && (
                        <del>
                          {formatPrice(
                            Number(item.product.price) *
                            Number(item.quantity)
                          )}
                        </del>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="cart-item-actions">
                  <button
                    onClick={() => moveToSaveForLater(item)}
                    title="Save for later"
                  >
                    <FaBookmark /> Save
                  </button>

                  <button
                    className="cart-remove"
                    title="Remove item"
                    aria-label="Remove item"
                    onClick={() =>
                      removeFromCart(
                        item.product.id,
                        item.selectedSize,
                        item.selectedColor
                      )
                    }
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            ))}

            {cartItems.length === 0 && (
              <div className="cart-empty-message">
                Your shopping bag is empty.
              </div>
            )}
          </div>

          {/* Saved For Later */}
          {savedForLater.length > 0 && (
            <section className="saved-section">
              <h3>
                SAVED FOR LATER ({savedForLater.length})
              </h3>

              <div className="cart-items-list">
                {savedForLater.map((item) => (
                  <div
                    key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}`}
                    className="saved-item"
                  >
                    <div className="saved-product">
                      <img
                        src={
                          item.product.image ||
                          item.product.images?.[0]
                        }
                        alt={
                          item.product.name ||
                          item.product.title ||
                          'Product'
                        }
                      />

                      <div>
                        <strong>
                          {item.product.name ||
                            item.product.title}
                        </strong>

                        <div className="cart-variant">
                          <span>Size: {item.selectedSize}</span>
                          <span>Color: {item.selectedColor}</span>
                        </div>

                        <div className="saved-price">
                          {formatPrice(
                            item.product.finalPrice ??
                            item.product.price
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      className="btn-secondary"
                      onClick={() =>
                        moveFromSaveForLaterToCart(item)
                      }
                    >
                      MOVE TO BAG
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN */}
        {cartItems.length > 0 && (
          <div className="cart-summary">

            {/* Coupon Section */}
            <div className="cart-panel">
              <h4 className="cart-panel-heading">
                <FaTag /> COUPONS & PROMOS
              </h4>

              {appliedCoupon ? (
                <div className="coupon-applied">
                  <div>
                    <strong>{appliedCoupon.code}</strong>
                    <small>
                      Saved {formatPrice(couponDiscount)}
                    </small>
                  </div>

                  <button
                    onClick={removeCoupon}
                    aria-label="Remove coupon"
                  >
                    <FaTimes />
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleApplyCoupon}
                  className="coupon-form"
                >
                  <input
                    type="text"
                    placeholder="Enter coupon code"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      setCouponError('');
                    }}
                    className="form-input"
                  />

                  <button
                    type="submit"
                    className="btn-primary"
                  >
                    APPLY
                  </button>
                </form>
              )}

              {couponError && (
                <p className="coupon-error">
                  {couponError}
                </p>
              )}
            </div>

            {/* Price Details */}
            <div className="cart-panel">
              <h4 className="cart-panel-heading">
                PRICE DETAILS ({totalItemsCount} Items)
              </h4>

              <div className="price-breakdown">

                <div className="price-row">
                  <span>Total MRP</span>
                  <span>{formatPrice(totalMRP)}</span>
                </div>

                {discountOnMRP > 0 && (
                  <div className="price-row cart-discount">
                    <span>Discount on MRP</span>
                    <span>-{formatPrice(discountOnMRP)}</span>
                  </div>
                )}

                {couponDiscount > 0 && (
                  <div className="price-row cart-discount">
                    <span>Coupon Discount</span>
                    <span>-{formatPrice(couponDiscount)}</span>
                  </div>
                )}

                <div className="price-row">
                  <span>Estimated GST</span>
                  <span>{formatPrice(gstAmount)}</span>
                </div>

                <div className="price-row">
                  <span>Shipping Fee</span>

                  {shippingCharge === 0 ? (
                    <strong className="cart-discount">
                      FREE
                    </strong>
                  ) : (
                    <span>{formatPrice(shippingCharge)}</span>
                  )}
                </div>
              </div>

              {/* Grand Total */}
              <div className="cart-grand-total">
                <span>Total Amount</span>
                <strong>{formatPrice(grandTotal)}</strong>
              </div>

              <button
                onClick={() => navigate('/checkout')}
                className="btn-primary cart-checkout-btn"
              >
                PROCEED TO CHECKOUT <FaArrowRight />
              </button>

              <div className="cart-secure">
                <FaShieldAlt />
                Safe & Secure Checkout
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;