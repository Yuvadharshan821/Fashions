import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { createOrderInDB } from '../firebase/services';
import { generateOrderId } from '../utils/formatters';
import Breadcrumbs from '../components/common/Breadcrumbs';
import confetti from 'canvas-confetti';

import {
  FaMapMarkerAlt,
  FaPlus,
  FaQrcode,
  FaMobileAlt,
  FaCopy,
  FaShoppingBag,
  FaCheckCircle
} from 'react-icons/fa';

import { toast } from 'react-toastify';

const EMPTY_ADDRESS = {
  name: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
  type: 'HOME'
};

const formatMoney = (value) =>
  Number(value || 0).toLocaleString('en-IN');

const CheckoutPage = () => {
  const navigate = useNavigate();
  const submittingRef = useRef(false);

  const {
    cartItems,
    grandTotal,
    totalMRP,
    discountOnMRP,
    couponDiscount = 0,
    gstAmount,
    shippingCharge,
    clearCart
  } = useCart();

  const { currentUser } = useAuth();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);
  const [newAddr, setNewAddr] = useState({ ...EMPTY_ADDRESS });
  const [loading, setLoading] = useState(false);

  // Replace with your actual merchant UPI details.
  const adminUPI = 'admin@upi';
  const adminPhone = '9876543210';

  const selectedAddress = addresses.find(
    (address) => address.id === selectedAddressId
  );

  const upiLink =
    `upi://pay?pa=${encodeURIComponent(adminUPI)}` +
    `&pn=${encodeURIComponent('Yuva Fashion World')}` +
    `&am=${Number(grandTotal || 0).toFixed(2)}` +
    `&cu=INR`;

  const qrUrl =
    `https://api.qrserver.com/v1/create-qr-code/` +
    `?size=180x180&data=${encodeURIComponent(upiLink)}`;

  const handleAddressChange = (e) => {
    const { name, value } = e.target;

    setNewAddr((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddAddressSubmit = (e) => {
    e.preventDefault();

    if (!/^[0-9]{10}$/.test(newAddr.phone)) {
      toast.error('Enter a valid 10-digit mobile number.');
      return;
    }

    if (!/^[0-9]{6}$/.test(newAddr.pincode)) {
      toast.error('Enter a valid 6-digit pincode.');
      return;
    }

    const created = {
      ...newAddr,
      id: `addr-${Date.now()}`,
      isDefault: addresses.length === 0
    };

    setAddresses((prev) => [...prev, created]);
    setSelectedAddressId(created.id);
    setNewAddr({ ...EMPTY_ADDRESS });
    setShowAddAddressModal(false);

    toast.success('Shipping address added!');
  };

  const handleCompletedPayment = async () => {
    if (submittingRef.current) return;

    if (!currentUser?.uid) {
      toast.error('Please sign in before placing an order.');
      return;
    }

    if (!selectedAddress) {
      toast.error('Please select a delivery address.');
      return;
    }

    if (!cartItems.length) {
      toast.error('Your shopping bag is empty.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const orderId = generateOrderId();
      const now = new Date().toISOString();

      const orderData = {
        id: orderId,
        orderId,
        userId: currentUser.uid,
        customerName: selectedAddress.name,
        customerEmail: currentUser.email || '',
        shippingAddress: selectedAddress,

        products: cartItems.map((item) => ({
          id: item.product.id,
          name: item.product.name || item.product.title || 'Product',
          price: Number(
            item.product.finalPrice ??
            item.product.price ??
            0
          ),
          quantity: Number(item.quantity),
          size: item.selectedSize || '',
          color: item.selectedColor || '',
          image:
            item.product.image ||
            item.product.images?.[0] ||
            ''
        })),

        totalMRP: Number(totalMRP || 0),
        discountOnMRP: Number(discountOnMRP || 0),
        couponDiscount: Number(couponDiscount || 0),
        gstAmount: Number(gstAmount || 0),
        shippingCharge: Number(shippingCharge || 0),
        totalPrice: Number(grandTotal || 0),

        paymentMethod: 'UPI',
        paymentStatus: 'Awaiting Verification',
        status: 'Pending',
        orderTime: now,
        createdAt: now
      };

      // Save the order before clearing the cart.
      await createOrderInDB(orderData);

      clearCart();

      toast.success(`Order ${orderId} placed successfully!`);
      navigate('/orders');

      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });
    } catch (error) {
      console.error('Order creation error:', error);
      toast.error('Failed to place order. Please try again.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const copyUPI = async () => {
    try {
      await navigator.clipboard.writeText(adminUPI);
      toast.success('UPI ID copied!');
    } catch {
      toast.error('Could not copy UPI ID.');
    }
  };

  if (!currentUser) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <FaShoppingBag size={48} />
        <h2>Please sign in to checkout</h2>
        <Link to="/login" className="btn-primary">
          SIGN IN
        </Link>
      </div>
    );
  }

  if (cartItems.length === 0 && !loading) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <FaShoppingBag size={48} />
        <h2>Your shopping bag is empty</h2>
        <Link to="/" className="btn-primary">
          CONTINUE SHOPPING
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBottom: '60px' }}>
      <Breadcrumbs />

      <style>{`
        .checkout-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
          gap: 30px;
          align-items: start;
        }

        .checkout-card {
          background: var(--surface);
          padding: 24px;
          border-radius: var(--radius-lg, 12px);
          border: 1px solid var(--border-color);
        }

        .checkout-heading {
          font-size: 16px;
          font-weight: 800;
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 16px;
        }

        .checkout-address {
          display: flex;
          gap: 12px;
          padding: 16px;
          border-radius: 8px;
          cursor: pointer;
          border: 1px solid var(--border-color);
        }

        .checkout-address.selected {
          border: 2px solid var(--primary);
          background: var(--primary-light);
        }

        .checkout-summary-row {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          font-size: 14px;
          margin-bottom: 10px;
        }

        .checkout-address-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 16px;
        }

        .checkout-payment {
          background: var(--bg-main);
          border: 1px solid var(--border-color);
          border-radius: 10px;
          padding: 20px;
          text-align: center;
        }

        .checkout-payment-detail {
          background: var(--surface);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .checkout-summary {
          position: sticky;
          top: 100px;
        }

        .checkout-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        @media (max-width: 768px) {
          .checkout-grid {
            grid-template-columns: 1fr;
            gap: 18px;
          }

          .checkout-card {
            padding: 16px;
          }

          .checkout-summary {
            position: static;
          }

          .checkout-payment {
            padding: 14px;
          }

          .checkout-heading {
            font-size: 14px;
          }
        }

        @media (max-width: 400px) {
          .checkout-form-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <h1 style={{
        fontSize: '24px',
        fontWeight: '800',
        margin: '20px 0'
      }}>
        CHECKOUT - YUVA FASHION WORLD
      </h1>

      <div className="checkout-grid">

        {/* LEFT COLUMN */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}>

          {/* SHIPPING ADDRESS */}
          <div className="checkout-card">

            <div className="checkout-address-header">
              <h2 className="checkout-heading" style={{ margin: 0 }}>
                <FaMapMarkerAlt style={{ color: 'var(--primary)' }} />
                1. SHIPPING ADDRESS
              </h2>

              <button
                className="btn-outline-primary"
                onClick={() => setShowAddAddressModal(true)}
                disabled={loading}
                style={{ fontSize: '12px', padding: '8px 12px' }}
              >
                <FaPlus /> ADD ADDRESS
              </button>
            </div>

            {addresses.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '24px 10px',
                color: 'var(--text-muted)'
              }}>
                <FaMapMarkerAlt size={30} />
                <p>Add a shipping address to continue.</p>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`checkout-address ${
                      selectedAddressId === addr.id ? 'selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="addressSelect"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                    />

                    <div>
                      <strong>{addr.name}</strong>

                      <div style={{
                        fontSize: '13px',
                        color: 'var(--text-muted)',
                        marginTop: '5px'
                      }}>
                        {addr.street}, {addr.city}, {addr.state}
                        {' - '}{addr.pincode}
                      </div>

                      <div style={{
                        fontSize: '13px',
                        marginTop: '5px'
                      }}>
                        Mobile: {addr.phone}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* UPI PAYMENT */}
          <div className="checkout-card">
            <h2 className="checkout-heading">
              <FaQrcode style={{ color: 'var(--primary)' }} />
              2. UPI PAYMENT
            </h2>

            <div className="checkout-payment">

              <h3 style={{
                fontSize: '16px',
                fontWeight: '800',
                color: 'var(--primary)'
              }}>
                Scan & Pay
              </h3>

              <p style={{
                fontSize: '13px',
                color: 'var(--text-muted)',
                margin: '8px 0 16px'
              }}>
                Scan using your preferred UPI app.
              </p>

              <div style={{
                display: 'inline-block',
                background: '#fff',
                padding: '14px',
                borderRadius: '10px',
                marginBottom: '16px'
              }}>
                <img
                  src={qrUrl}
                  alt="UPI payment QR code"
                  style={{
                    width: '180px',
                    height: '180px',
                    display: 'block'
                  }}
                />

                <div style={{
                  fontWeight: '800',
                  color: '#000',
                  marginTop: '8px'
                }}>
                  PAY ₹{formatMoney(grandTotal)}
                </div>
              </div>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                textAlign: 'left'
              }}>

                <div className="checkout-payment-detail">
                  <div>
                    <small>UPI ID</small>
                    <div><strong>{adminUPI}</strong></div>
                  </div>

                  <button
                    onClick={copyUPI}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      cursor: 'pointer'
                    }}
                  >
                    <FaCopy /> Copy
                  </button>
                </div>

                <div className="checkout-payment-detail">
                  <FaMobileAlt style={{ color: 'var(--primary)' }} />

                  <div>
                    <small>UPI PHONE NUMBER</small>
                    <div><strong>{adminPhone}</strong></div>
                  </div>
                </div>

              </div>

              <p style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
                marginTop: '16px'
              }}>
                After paying, submit your order. Payment will be
                verified by the admin.
              </p>

              <button
                className="btn-primary"
                onClick={handleCompletedPayment}
                disabled={loading || !selectedAddress}
                style={{
                  width: '100%',
                  padding: '15px',
                  marginTop: '16px',
                  opacity: loading || !selectedAddress ? 0.6 : 1
                }}
              >
                {loading
                  ? 'PLACING ORDER...'
                  : 'I HAVE COMPLETED PAYMENT'}
              </button>

            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: ORDER SUMMARY */}
        <div className="checkout-card checkout-summary">

          <h3 style={{
            fontSize: '16px',
            fontWeight: '800',
            marginBottom: '16px',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '12px'
          }}>
            ORDER SUMMARY ({cartItems.length} Items)
          </h3>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            marginBottom: '20px'
          }}>

            {cartItems.map((item, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <img
                  src={
                    item.product.image ||
                    item.product.images?.[0] ||
                    ''
                  }
                  alt={item.product.title || item.product.name || 'Product'}
                  style={{
                    width: '50px',
                    height: '65px',
                    objectFit: 'cover',
                    borderRadius: '5px'
                  }}
                />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: '700'
                  }}>
                    {item.product.name || item.product.title}
                  </div>

                  <div style={{
                    fontSize: '12px',
                    color: 'var(--text-muted)'
                  }}>
                    Qty: {item.quantity} | Size: {item.selectedSize}
                  </div>
                </div>

                <strong style={{ fontSize: '13px' }}>
                  ₹{formatMoney(
                    Number(
                      item.product.finalPrice ??
                      item.product.price ??
                      0
                    ) * item.quantity
                  )}
                </strong>
              </div>
            ))}

          </div>

          <div style={{
            borderTop: '1px solid var(--border-color)',
            marginBottom: '16px'
          }} />

          <div className="checkout-summary-row">
            <span>Total MRP</span>
            <span>₹{formatMoney(totalMRP)}</span>
          </div>

          <div className="checkout-summary-row" style={{ color: 'var(--success)' }}>
            <span>Product Discount</span>
            <span>-₹{formatMoney(discountOnMRP)}</span>
          </div>

          {Number(couponDiscount) > 0 && (
            <div className="checkout-summary-row" style={{ color: 'var(--success)' }}>
              <span>Coupon Discount</span>
              <span>-₹{formatMoney(couponDiscount)}</span>
            </div>
          )}

          <div className="checkout-summary-row">
            <span>GST Tax</span>
            <span>+₹{formatMoney(gstAmount)}</span>
          </div>

          <div className="checkout-summary-row">
            <span>Delivery Charges</span>

            {Number(shippingCharge) > 0 ? (
              <span>₹{formatMoney(shippingCharge)}</span>
            ) : (
              <span style={{ color: 'var(--success)' }}>FREE</span>
            )}
          </div>

          <div style={{
            borderTop: '1px solid var(--border-color)',
            margin: '16px 0'
          }} />

          <div className="checkout-summary-row" style={{
            fontSize: '18px',
            fontWeight: '900',
            color: 'var(--primary)'
          }}>
            <span>Payable Amount</span>
            <span>₹{formatMoney(grandTotal)}</span>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            fontSize: '12px',
            color: 'var(--text-muted)',
            marginTop: '16px'
          }}>
            <FaCheckCircle style={{ color: 'var(--success)' }} />
            Order summary
          </div>

        </div>

      </div>

      {/* ADD ADDRESS MODAL */}
      {showAddAddressModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowAddAddressModal(false)}
        >
          <div
            className="modal-content"
            style={{
              maxWidth: '500px',
              width: '95%',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{
              fontSize: '18px',
              fontWeight: '800',
              marginBottom: '16px'
            }}>
              Add Shipping Address
            </h3>

            <form
              onSubmit={handleAddAddressSubmit}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              <input
                className="form-input"
                name="name"
                placeholder="Full Name"
                value={newAddr.name}
                onChange={handleAddressChange}
                required
              />

              <input
                className="form-input"
                name="phone"
                type="tel"
                placeholder="10-Digit Mobile Number"
                value={newAddr.phone}
                onChange={handleAddressChange}
                pattern="[0-9]{10}"
                maxLength={10}
                required
              />

              <input
                className="form-input"
                name="street"
                placeholder="Flat / Street / House No."
                value={newAddr.street}
                onChange={handleAddressChange}
                required
              />

              <div className="checkout-form-row">
                <input
                  className="form-input"
                  name="city"
                  placeholder="City"
                  value={newAddr.city}
                  onChange={handleAddressChange}
                  required
                />

                <input
                  className="form-input"
                  name="state"
                  placeholder="State"
                  value={newAddr.state}
                  onChange={handleAddressChange}
                  required
                />
              </div>

              <input
                className="form-input"
                name="pincode"
                placeholder="6-Digit Pincode"
                value={newAddr.pincode}
                onChange={handleAddressChange}
                pattern="[0-9]{6}"
                maxLength={6}
                required
              />

              <select
                className="form-input"
                name="type"
                value={newAddr.type}
                onChange={handleAddressChange}
              >
                <option value="HOME">Home</option>
                <option value="WORK">Work</option>
                <option value="OTHER">Other</option>
              </select>

              <button type="submit" className="btn-primary">
                SAVE & DELIVER HERE
              </button>

              <button
                type="button"
                className="btn-outline-primary"
                onClick={() => setShowAddAddressModal(false)}
              >
                CANCEL
              </button>

            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;