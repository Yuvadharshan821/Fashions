import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useTheme } from '../../context/ThemeContext';
import { useProducts } from '../../context/ProductContext';
import AuthModal from './AuthModal';

import {
  FaSearch,
  FaHeart,
  FaShoppingBag,
  FaUser,
  FaMoon,
  FaSun,
  FaBars,
  FaTimes,
  FaHistory,
  FaTrash,
  FaCrown,
  FaChevronDown,
  FaLock
} from 'react-icons/fa';

const NAV_CATEGORIES = [
  'Men',
  'Women',
  'Kids',
  'Footwear',
  'Beauty',
  'Accessories',
  'Electronics',
  'Home',
  'Sports'
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    userProfile,
    isAdmin,
    logout,
    isAuthModalOpen,
    closeAuthModal
  } = useAuth();

  const { totalItemsCount } = useCart();
  const { wishlist } = useWishlist();
  const { isDarkMode, toggleTheme } = useTheme();

  const {
    products,
    searchQuery,
    setSearchQuery,
    searchHistory,
    addSearchToHistory,
    clearSearchHistory
  } = useProducts();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const searchRef = useRef(null);
  const profileRef = useRef(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(e.target)
      ) {
        setIsSearchFocused(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(e.target)
      ) {
        setIsProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close menus after navigation
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsProfileDropdownOpen(false);
    setIsSearchFocused(false);
  }, [location.pathname, location.search]);

  // Search matching products
  const matchingProducts = searchQuery.trim()
    ? products
        .filter(
          (p) =>
            p.status !== 'Hidden' &&
            p.status !== 'Out of Stock'
        )
        .filter((p) => {
          const term = searchQuery.trim().toLowerCase();

          return (
            (p.name || p.title || '').toLowerCase().includes(term) ||
            (p.brand || '').toLowerCase().includes(term) ||
            (p.category || '').toLowerCase().includes(term)
          );
        })
        .slice(0, 5)
    : [];

  const handleSearchSubmit = (e) => {
    e.preventDefault();

    if (searchQuery.trim()) {
      addSearchToHistory(searchQuery.trim());
      setIsSearchFocused(false);
      setIsMobileMenuOpen(false);

      navigate(
        `/search?q=${encodeURIComponent(searchQuery.trim())}`
      );
    }
  };

  const handleSelectHistory = (term) => {
    setSearchQuery(term);
    addSearchToHistory(term);
    setIsSearchFocused(false);
    setIsMobileMenuOpen(false);

    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const isCategoryActive = (category) => {
    return (
      location.pathname.toLowerCase() ===
      `/category/${category.toLowerCase()}`
    );
  };

  const categoryLinkStyle = (category) => ({
    fontSize: '13px',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    color: isCategoryActive(category)
      ? 'var(--primary)'
      : 'var(--text-main)',
    borderBottom: isCategoryActive(category)
      ? '3px solid var(--primary)'
      : '3px solid transparent',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    whiteSpace: 'nowrap',
    textDecoration: 'none',
    transition: 'color 0.2s ease'
  });

  const actionLinkStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    position: 'relative',
    color: 'var(--text-main)',
    textDecoration: 'none'
  };

  const profileLinkStyle = {
    display: 'block',
    padding: '9px 16px',
    fontSize: '13px',
    color: 'var(--text-main)',
    fontWeight: '500',
    textDecoration: 'none'
  };

  return (
    <>
      <header className="glass-header">
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '80px',
            gap: '16px'
          }}
        >
          {/* Logo and mobile menu button */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            <button
              type="button"
              className="mobile-only navbar-mobile-toggle"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '20px',
                color: 'var(--text-main)',
                cursor: 'pointer'
              }}
            >
              {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
            </button>

            <Link
              to="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                textDecoration: 'none'
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(135deg, #FF6B00, #FF3F6C)',
                  color: '#FFFFFF',
                  fontWeight: '900',
                  fontSize: '18px',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  letterSpacing: '0.5px',
                  boxShadow: 'var(--shadow-orange)',
                  whiteSpace: 'nowrap'
                }}
              >
                YUVA-FASHION WORLD
              </div>
            </Link>
          </div>

          {/* Desktop category navigation - NO DROPDOWNS */}
          <nav
            className="desktop-only navbar-category-links"
            style={{
              display: 'flex',
              gap: '18px',
              alignItems: 'center',
              height: '100%'
            }}
          >
            {NAV_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/category/${category.toLowerCase()}`}
                style={categoryLinkStyle(category)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = isCategoryActive(category)
                    ? 'var(--primary)'
                    : 'var(--text-main)';
                }}
              >
                {category}
              </Link>
            ))}
          </nav>

          {/* Search bar */}
          <div
            ref={searchRef}
            className="navbar-search"
            style={{
              position: 'relative',
              flex: 1,
              maxWidth: '300px'
            }}
          >
            <form onSubmit={handleSearchSubmit}>
              <div style={{ position: 'relative' }}>
                <button
                  type="submit"
                  aria-label="Search products"
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  <FaSearch />
                </button>

                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  className="form-input"
                  style={{
                    width: '100%',
                    paddingLeft: '40px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--bg-main)',
                    fontSize: '13px'
                  }}
                />
              </div>
            </form>

            {/* Search suggestions only */}
            {isSearchFocused && (
              <div
                style={{
                  position: 'absolute',
                  top: '46px',
                  left: 0,
                  right: 0,
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: 1200,
                  padding: '12px 0',
                  maxHeight: '360px',
                  overflowY: 'auto'
                }}
              >
                {/* Recent searches */}
                {!searchQuery && searchHistory.length > 0 && (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '6px 16px',
                        fontSize: '11px',
                        color: 'var(--text-muted)',
                        fontWeight: '700'
                      }}
                    >
                      <span>RECENT SEARCHES</span>

                      <button
                        type="button"
                        onClick={clearSearchHistory}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--danger)',
                          fontSize: '11px',
                          cursor: 'pointer'
                        }}
                      >
                        <FaTrash /> Clear
                      </button>
                    </div>

                    {searchHistory.map((term, index) => (
                      <button
                        type="button"
                        key={index}
                        onClick={() => handleSelectHistory(term)}
                        style={{
                          width: '100%',
                          padding: '10px 16px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          cursor: 'pointer',
                          fontSize: '13px',
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-main)',
                          textAlign: 'left'
                        }}
                      >
                        <FaHistory />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Matching products */}
                {searchQuery.trim() && matchingProducts.length > 0 && (
                  <div>
                    <div
                      style={{
                        padding: '6px 16px',
                        fontSize: '11px',
                        color: 'var(--text-muted)',
                        fontWeight: '700'
                      }}
                    >
                      MATCHING PRODUCTS
                    </div>

                    {matchingProducts.map((prod) => (
                      <Link
                        key={prod.id}
                        to={`/product/${prod.id}`}
                        onClick={() => setIsSearchFocused(false)}
                        style={{
                          padding: '10px 16px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          color: 'var(--text-main)',
                          textDecoration: 'none'
                        }}
                      >
                        <img
                          src={prod.image || prod.images?.[0]}
                          alt={prod.name || prod.title}
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '4px',
                            objectFit: 'cover'
                          }}
                        />

                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: '600',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden'
                            }}
                          >
                            {prod.name || prod.title}
                          </div>

                          <div
                            style={{
                              fontSize: '11px',
                              color: 'var(--primary)',
                              fontWeight: '700'
                            }}
                          >
                            ₹{prod.finalPrice ?? prod.price}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {searchQuery.trim() && matchingProducts.length === 0 && (
                  <div
                    style={{
                      padding: '16px',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      fontSize: '13px'
                    }}
                  >
                    No products found matching "{searchQuery}"
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right-side action icons */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}
          >
            {/* Dark mode */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light mode"
              title="Toggle Dark/Light Mode"
              style={{
                fontSize: '18px',
                color: isDarkMode ? '#FFD700' : 'var(--text-main)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-main)',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              {isDarkMode ? <FaSun /> : <FaMoon />}
            </button>

            {/* Wishlist */}
            <Link to="/wishlist" style={actionLinkStyle}>
              <FaHeart style={{ fontSize: '18px' }} />

              <span style={{ fontSize: '10px', fontWeight: '700', marginTop: '2px' }}>
                Wishlist
              </span>

              {wishlist.length > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-6px',
                    right: '-4px',
                    backgroundColor: 'var(--danger)',
                    color: '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: '800',
                    minWidth: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Shopping bag */}
            <Link to="/cart" style={actionLinkStyle}>
              <FaShoppingBag style={{ fontSize: '18px' }} />

              <span style={{ fontSize: '10px', fontWeight: '700', marginTop: '2px' }}>
                Bag
              </span>

              {totalItemsCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-6px',
                    right: '-4px',
                    backgroundColor: 'var(--primary)',
                    color: '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: '800',
                    minWidth: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {totalItemsCount}
                </span>
              )}
            </Link>

            {/* Profile */}
            <div ref={profileRef} style={{ position: 'relative' }}>
              {userProfile ? (
                <button
                  type="button"
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  aria-expanded={isProfileDropdownOpen}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    cursor: 'pointer',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-main)'
                  }}
                >
                  <img
                    src={
                      userProfile.photoURL ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
                    }
                    alt={userProfile.name || 'Profile'}
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '50%',
                      objectFit: 'cover'
                    }}
                  />

                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: '700',
                      marginTop: '2px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '2px'
                    }}
                  >
                    {isAdmin && <FaCrown style={{ color: '#FFD700' }} />}
                    Profile <FaChevronDown style={{ fontSize: '8px' }} />
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAuthOpen(true)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-main)',
                    cursor: 'pointer'
                  }}
                >
                  <FaUser style={{ fontSize: '18px' }} />

                  <span style={{ fontSize: '10px', fontWeight: '700', marginTop: '2px' }}>
                    Profile
                  </span>
                </button>
              )}

              {/* Profile dropdown - separate from categories */}
              {isProfileDropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    backgroundColor: 'var(--surface)',
                    boxShadow: 'var(--shadow-lg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    width: '220px',
                    padding: '12px 0',
                    zIndex: 1300
                  }}
                >
                  {userProfile && (
                    <div
                      style={{
                        padding: '8px 16px',
                        borderBottom: '1px solid var(--border-color)',
                        marginBottom: '8px'
                      }}
                    >
                      <div style={{ fontSize: '14px', fontWeight: '700' }}>
                        {userProfile.name}
                      </div>

                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {userProfile.email}
                      </div>

                      {isAdmin && (
                        <span className="badge-discount">
                          ADMIN USER
                        </span>
                      )}
                    </div>
                  )}

                  <Link to="/profile" style={profileLinkStyle}>
                    My Profile
                  </Link>

                  <Link to="/orders" style={profileLinkStyle}>
                    My Orders & Tracking
                  </Link>

                  <Link to="/wishlist" style={profileLinkStyle}>
                    My Wishlist
                  </Link>

                  {isAdmin ? (
                    <Link
                      to="/admin"
                      style={{
                        ...profileLinkStyle,
                        color: 'var(--primary)',
                        fontWeight: '700'
                      }}
                    >
                      <FaCrown /> Admin Dashboard
                    </Link>
                  ) : (
                    <Link
                      to="/admin-login"
                      style={{
                        ...profileLinkStyle,
                        color: 'var(--primary)',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <FaLock /> Admin Login
                    </Link>
                  )}

                  {userProfile && (
                    <div
                      style={{
                        borderTop: '1px solid var(--border-color)',
                        marginTop: '8px',
                        paddingTop: '8px'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          logout();
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '8px 16px',
                          fontSize: '13px',
                          color: 'var(--danger)',
                          fontWeight: '600',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile navigation - direct category links */}
        {isMobileMenuOpen && (
          <nav
            className="navbar-mobile-categories"
            style={{
              backgroundColor: 'var(--surface)',
              borderTop: '1px solid var(--border-color)',
              padding: '12px 16px'
            }}
          >
            {NAV_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/category/${category.toLowerCase()}`}
                onClick={() => setIsMobileMenuOpen(false)}
                style={{
                  display: 'block',
                  padding: '12px 16px',
                  fontSize: '14px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                  color: isCategoryActive(category)
                    ? 'var(--primary)'
                    : 'var(--text-main)',
                  borderBottom: '1px solid var(--border-color)'
                }}
              >
                {category}
              </Link>
            ))}
          </nav>
        )}
      </header>

      {/* Authentication modal */}
      <AuthModal
        isOpen={isAuthOpen || isAuthModalOpen}
        onClose={() => {
          setIsAuthOpen(false);
          closeAuthModal();
        }}
      />
    </>
  );
};

export default Navbar;