import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import {
  fetchUserOrders,
  updateOrderStatusInDB
} from '../firebase/services';

import Breadcrumbs from '../components/common/Breadcrumbs';
import { formatDate } from '../utils/formatters';

import {
  FaBox,
  FaTruck,
  FaCheckCircle,
  FaFileInvoice,
  FaBan,
  FaTimes,
  FaShoppingBag,
  FaClock
} from 'react-icons/fa';

import { toast } from 'react-toastify';

const STATUS_STEPS = [
  'Pending',
  'Packed',
  'Shipped',
  'Delivered'
];

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const getOrderProducts = (order) => {
  if (Array.isArray(order?.products)) return order.products;
  if (Array.isArray(order?.items)) return order.items;
  return [];
};

const getProductDetails = (item) => {
  const product = item.product || item;

  return {
    title: product.title || product.name || 'Product',
    brand: product.brand || '',
    image:
      product.images?.[0] ||
      product.image ||
      product.imageUrl ||
      '',
    price: Number(
      product.finalPrice ??
      product.price ??
      item.price ??
      0
    ),
    quantity: Number(item.quantity || 1),
    size: item.selectedSize || item.size || '',
    color: item.selectedColor || item.color || ''
  };
};

const getOrderTotal = (order) =>
  Number(order.totalPrice ?? order.totalAmount ?? 0);

const OrdersPage = () => {
  const { currentUser } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] =
    useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;

    const loadOrders = async () => {
      setLoading(true);

      if (!currentUser?.uid) {
        setOrders([]);
        setLoading(false);
        return;
      }

      try {
        const userOrders = await fetchUserOrders(currentUser.uid);

        if (active) {
          setOrders(Array.isArray(userOrders) ? userOrders : []);
        }
      } catch (error) {
        console.error('Error loading orders:', error);

        if (active) {
          toast.error('Failed to load your orders.');
          setOrders([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOrders();

    return () => {
      active = false;
    };
  }, [currentUser?.uid]);

  const handleCancelOrder = async (orderId) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this order?'
    );

    if (!confirmed) return;

    try {
      setCancellingId(orderId);

      await updateOrderStatusInDB(orderId, 'Cancelled');

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, status: 'Cancelled' }
            : order
        )
      );

      toast.success('Order cancelled successfully.');
    } catch (error) {
      console.error('Cancellation error:', error);
      toast.error('Failed to cancel order.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div
      className="container"
      style={{ paddingBottom: '60px' }}
    >
      <Breadcrumbs />

      <style>{`
        .orders-page-card {
          background: var(--surface);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg, 12px);
          padding: 24px;
        }

        .orders-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 16px;
          margin-bottom: 20px;
        }

        .orders-product {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 12px 0;
        }

        .orders-product-image {
          width: 70px;
          height: 85px;
          object-fit: cover;
          border-radius: 6px;
          background: var(--bg-main);
          flex-shrink: 0;
        }

        .orders-tracking {
          background: var(--bg-main);
          padding: 20px;
          border-radius: 10px;
          margin-bottom: 20px;
        }

        .orders-timeline {
          display: flex;
          justify-content: space-between;
          position: relative;
        }

        .orders-timeline-line {
          position: absolute;
          top: 15px;
          left: 12.5%;
          right: 12.5%;
          height: 3px;
          background: var(--border-color);
        }

        .orders-step {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 25%;
          position: relative;
          z-index: 1;
        }

        .orders-step-circle {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 700;
        }

        .orders-actions {
          display: flex;
          justify-content: flex-end;
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid var(--border-color);
        }

        .invoice-modal {
          max-width: 650px;
          width: 95%;
          max-height: 90vh;
          overflow-y: auto;
        }

        @media (max-width: 600px) {
          .orders-page-card {
            padding: 14px;
          }

          .orders-header {
            flex-direction: column;
            align-items: flex-start;
          }

          .orders-tracking {
            padding: 12px 6px;
          }

          .orders-product {
            gap: 10px;
            flex-wrap: wrap;
          }

          .orders-product-image {
            width: 55px;
            height: 70px;
          }

          .orders-step-label {
            font-size: 10px !important;
          }

          .orders-step-circle {
            width: 26px;
            height: 26px;
          }

          .orders-timeline-line {
            top: 12px;
          }
        }

        @media print {
          body * {
            visibility: hidden;
          }

          .invoice-print-area,
          .invoice-print-area * {
            visibility: visible;
          }

          .invoice-print-area {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            max-width: none;
            background: white;
            color: black;
          }

          .invoice-no-print {
            display: none !important;
          }
        }
      `}</style>

      <h1
        style={{
          fontSize: '24px',
          fontWeight: '800',
          margin: '20px 0'
        }}
      >
        MY ORDERS & TRACKING
      </h1>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <FaClock style={{ fontSize: '32px' }} />
          <p>Loading your orders...</p>
        </div>
      ) : !currentUser ? (
        <div
          className="orders-page-card"
          style={{ textAlign: 'center', padding: '50px 20px' }}
        >
          <FaShoppingBag
            style={{ fontSize: '48px', color: 'var(--primary)' }}
          />

          <h3>Please sign in</h3>

          <p style={{ color: 'var(--text-muted)' }}>
            Sign in to view and track your orders.
          </p>

          <Link to="/login" className="btn-primary">
            SIGN IN
          </Link>
        </div>
      ) : orders.length === 0 ? (
        <div
          className="orders-page-card"
          style={{ textAlign: 'center', padding: '50px 20px' }}
        >
          <FaBox
            style={{
              fontSize: '48px',
              color: 'var(--text-muted)',
              marginBottom: '16px'
            }}
          />

          <h3>No Orders Found</h3>

          <p style={{ color: 'var(--text-muted)' }}>
            You haven't placed any orders yet.
          </p>

          <Link to="/" className="btn-primary">
            START SHOPPING
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px'
          }}
        >
          {orders.map((order) => {
            const status = order.status || 'Pending';
            const currentStepIdx = STATUS_STEPS.indexOf(status);
            const isCancelled = status === 'Cancelled';
            const products = getOrderProducts(order);

            const canCancel =
              !isCancelled &&
              status !== 'Delivered' &&
              status !== 'Shipped';

            return (
              <div
                key={order.id}
                className="orders-page-card"
              >
                {/* Order Header */}
                <div className="orders-header">
                  <div>
                    <div
                      style={{
                        fontSize: '15px',
                        fontWeight: '800',
                        color: 'var(--primary)',
                        overflowWrap: 'anywhere'
                      }}
                    >
                      ORDER #{order.orderId || order.id}
                    </div>

                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--text-muted)',
                        marginTop: '4px'
                      }}
                    >
                      Placed on:{' '}
                      {formatDate(order.createdAt || order.orderTime)}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}
                  >
                    <strong>
                      Total: {formatCurrency(getOrderTotal(order))}
                    </strong>

                    <button
                      onClick={() => setSelectedInvoiceOrder(order)}
                      className="btn-outline-primary"
                      style={{
                        padding: '8px 12px',
                        fontSize: '12px'
                      }}
                    >
                      <FaFileInvoice /> INVOICE
                    </button>
                  </div>
                </div>

                {/* Tracking Timeline */}
                {!isCancelled ? (
                  <div className="orders-tracking">
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: '700',
                        marginBottom: '16px'
                      }}
                    >
                      <FaTruck /> TRACKING TIMELINE
                    </div>

                    <div className="orders-timeline">
                      <div className="orders-timeline-line" />

                      {STATUS_STEPS.map((step, idx) => {
                        const isDone = idx <= currentStepIdx;

                        return (
                          <div
                            key={step}
                            className="orders-step"
                          >
                            <div
                              className="orders-step-circle"
                              style={{
                                backgroundColor: isDone
                                  ? 'var(--primary)'
                                  : 'var(--surface)',
                                color: isDone
                                  ? '#fff'
                                  : 'var(--text-muted)',
                                border: isDone
                                  ? 'none'
                                  : '2px solid var(--border-color)'
                              }}
                            >
                              {isDone ? (
                                <FaCheckCircle />
                              ) : (
                                idx + 1
                              )}
                            </div>

                            <span
                              className="orders-step-label"
                              style={{
                                fontSize: '12px',
                                marginTop: '6px',
                                fontWeight: isDone ? '700' : '500',
                                color: isDone
                                  ? 'var(--text-main)'
                                  : 'var(--text-muted)'
                              }}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      background: 'rgba(255, 63, 108, 0.1)',
                      color: 'var(--danger, #dc2626)',
                      padding: '12px',
                      borderRadius: '8px',
                      marginBottom: '16px',
                      fontWeight: '700'
                    }}
                  >
                    <FaBan /> Order Cancelled
                  </div>
                )}

                {/* Ordered Products */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  {products.map((item, idx) => {
                    const product = getProductDetails(item);

                    return (
                      <div
                        key={idx}
                        className="orders-product"
                        style={{
                          borderBottom:
                            idx < products.length - 1
                              ? '1px solid var(--border-color)'
                              : 'none'
                        }}
                      >
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.title}
                            className="orders-product-image"
                          />
                        ) : (
                          <div
                            className="orders-product-image"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <FaBox />
                          </div>
                        )}

                        <div style={{ flex: 1, minWidth: '110px' }}>
                          <div
                            style={{
                              fontSize: '14px',
                              fontWeight: '700'
                            }}
                          >
                            {product.title}
                          </div>

                          {product.brand && (
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--text-muted)'
                              }}
                            >
                              {product.brand}
                            </div>
                          )}

                          <div
                            style={{
                              fontSize: '12px',
                              color: 'var(--text-muted)',
                              marginTop: '4px'
                            }}
                          >
                            {product.size && `Size: ${product.size} | `}
                            {product.color && `Color: ${product.color} | `}
                            Qty: {product.quantity}
                          </div>
                        </div>

                        <strong style={{ fontSize: '15px' }}>
                          {formatCurrency(
                            product.price * product.quantity
                          )}
                        </strong>
                      </div>
                    );
                  })}
                </div>

                {/* Payment Method */}
                {order.paymentMethod && (
                  <div
                    style={{
                      fontSize: '13px',
                      color: 'var(--text-muted)',
                      marginTop: '12px'
                    }}
                  >
                    Payment: {order.paymentMethod}
                  </div>
                )}

                {/* Cancel Order */}
                {canCancel && (
                  <div className="orders-actions">
                    <button
                      disabled={cancellingId === order.id}
                      onClick={() => handleCancelOrder(order.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--danger, #dc2626)',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      <FaBan />{' '}
                      {cancellingId === order.id
                        ? 'Cancelling...'
                        : 'Cancel Order'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Invoice Modal */}
      {selectedInvoiceOrder && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedInvoiceOrder(null)}
        >
          <div
            className="modal-content invoice-modal invoice-print-area"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '2px solid var(--primary)',
                paddingBottom: '12px',
                marginBottom: '20px'
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: '20px',
                    fontWeight: '900',
                    color: 'var(--primary)'
                  }}
                >
                  YUVA FASHION WORLD
                </h2>

                <div style={{ fontSize: '12px' }}>
                  Order Invoice
                </div>
              </div>

              <button
                className="invoice-no-print"
                onClick={() => setSelectedInvoiceOrder(null)}
                style={{ background: 'none', border: 'none' }}
                aria-label="Close invoice"
              >
                <FaTimes />
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                fontSize: '12px',
                marginBottom: '20px'
              }}
            >
              <div>
                <strong>Order ID:</strong>{' '}
                #{selectedInvoiceOrder.orderId ||
                  selectedInvoiceOrder.id}
                <br />

                <strong>Order Date:</strong>{' '}
                {formatDate(
                  selectedInvoiceOrder.createdAt ||
                  selectedInvoiceOrder.orderTime
                )}
                <br />

                <strong>Payment:</strong>{' '}
                {selectedInvoiceOrder.paymentMethod || 'N/A'}
              </div>

              <div>
                <strong>Bill To:</strong>
                <br />

                {selectedInvoiceOrder.customerName}
                <br />

                {selectedInvoiceOrder.shippingAddress?.street}
                <br />

                {selectedInvoiceOrder.shippingAddress?.city},{' '}
                {selectedInvoiceOrder.shippingAddress?.state}{' '}
                {selectedInvoiceOrder.shippingAddress?.pincode}
              </div>
            </div>

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '12px',
                marginBottom: '20px'
              }}
            >
              <thead>
                <tr
                  style={{
                    background: 'var(--bg-main)',
                    textAlign: 'left'
                  }}
                >
                  <th style={{ padding: '8px' }}>Product</th>
                  <th style={{ padding: '8px' }}>Qty</th>
                  <th style={{ padding: '8px', textAlign: 'right' }}>
                    Amount
                  </th>
                </tr>
              </thead>

              <tbody>
                {getOrderProducts(selectedInvoiceOrder).map(
                  (item, idx) => {
                    const product = getProductDetails(item);

                    return (
                      <tr
                        key={idx}
                        style={{
                          borderBottom: '1px solid var(--border-color)'
                        }}
                      >
                        <td style={{ padding: '8px' }}>
                          {product.title}
                          {product.size && ` (${product.size})`}
                        </td>

                        <td style={{ padding: '8px' }}>
                          {product.quantity}
                        </td>

                        <td
                          style={{
                            padding: '8px',
                            textAlign: 'right'
                          }}
                        >
                          {formatCurrency(
                            product.price * product.quantity
                          )}
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>

            <div
              style={{
                textAlign: 'right',
                fontSize: '17px',
                fontWeight: '900',
                color: 'var(--primary)',
                marginBottom: '20px'
              }}
            >
              Grand Total:{' '}
              {formatCurrency(getOrderTotal(selectedInvoiceOrder))}
            </div>

            <button
              className="btn-primary invoice-no-print"
              onClick={() => window.print()}
              style={{ width: '100%' }}
            >
              <FaFileInvoice /> PRINT / SAVE INVOICE PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersPage;