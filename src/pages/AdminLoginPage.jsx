import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  FaLock,
  FaEnvelope,
  FaShieldAlt,
  FaEye,
  FaEyeSlash,
  FaSpinner
} from "react-icons/fa";
import { toast } from "react-toastify";

const AdminLoginPage = () => {
  const navigate = useNavigate();
  const { toggleDemoAdminRole, isAdmin } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAdminLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (
      email.trim().toLowerCase() !== "admin@gmail.com" ||
      password.trim() !== "123456"
    ) {
      setError("Invalid admin email or password.");
      toast.error("Invalid admin credentials.");
      return;
    }

    setLoading(true);

    try {
      if (!isAdmin) {
        await toggleDemoAdminRole();
      }

      toast.success("Admin login successful!");
      navigate("/admin-dashboard", { replace: true });
    } catch (err) {
      setError("Unable to log in. Please try again.");
      toast.error("Admin login failed.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "14px 42px",
    backgroundColor: "#141414",
    border: "1px solid #333",
    borderRadius: "8px",
    color: "#fff",
    boxSizing: "border-box",
    fontSize: "14px"
  };

  const labelStyle = {
    display: "block",
    fontSize: "13px",
    fontWeight: 700,
    color: "#ccc",
    marginBottom: "8px"
  };

  const iconStyle = {
    position: "absolute",
    left: "14px",
    top: "50%",
    transform: "translateY(-50%)",
    color: "#888"
  };

  return (
    <div
      style={{
        width: "calc(100% - 32px)",
        maxWidth: "440px",
        margin: "50px auto",
        backgroundColor: "#1E1E1E",
        padding: "clamp(20px, 5vw, 36px)",
        borderRadius: "16px",
        border: "1px solid #333",
        boxShadow: "0 8px 30px rgba(0,0,0,0.5)",
        boxSizing: "border-box"
      }}
    >
      <div style={{ textAlign: "center", marginBottom: "28px" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "70px",
            height: "70px",
            borderRadius: "50%",
            backgroundColor: "rgba(255,107,0,0.15)",
            color: "#FF6B00",
            fontSize: "30px",
            marginBottom: "16px"
          }}
        >
          <FaShieldAlt />
        </div>

        <h1
          style={{
            fontSize: "24px",
            fontWeight: 800,
            color: "#fff",
            margin: 0
          }}
        >
          Admin Portal Login
        </h1>

        <p
          style={{
            fontSize: "13px",
            color: "#aaa",
            marginTop: "8px"
          }}
        >
          Yuva Fashion World
        </p>

        <p style={{ fontSize: "12px", color: "#888" }}>
          Store Management Dashboard
        </p>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            backgroundColor: "rgba(255,63,108,0.12)",
            color: "#FF6B85",
            padding: "12px",
            borderRadius: "8px",
            fontSize: "13px",
            marginBottom: "18px",
            textAlign: "center"
          }}
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdminLogin}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "18px"
        }}
      >
        <div>
          <label htmlFor="admin-email" style={labelStyle}>
            Admin Email
          </label>

          <div style={{ position: "relative" }}>
            <FaEnvelope style={iconStyle} />

            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              style={inputStyle}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-password" style={labelStyle}>
            Admin Password
          </label>

          <div style={{ position: "relative" }}>
            <FaLock style={iconStyle} />

            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              style={inputStyle}
              required
            />

            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: "absolute",
                right: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                color: "#aaa",
                cursor: "pointer",
                fontSize: "17px"
              }}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#141414",
            padding: "12px 14px",
            borderRadius: "8px",
            fontSize: "12px",
            color: "#aaa",
            lineHeight: 1.7,
            border: "1px solid #282828"
          }}
        >
          <strong style={{ color: "#FF6B00" }}>
            Demo Admin Credentials
          </strong>
          <br />
          Email: admin@gmail.com
          <br />
          Password: 123456
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary"
          style={{
            width: "100%",
            padding: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            opacity: loading ? 0.7 : 1,
            cursor: loading ? "not-allowed" : "pointer"
          }}
        >
          {loading ? (
            <>
              <FaSpinner className="spin" /> Logging in...
            </>
          ) : (
            <>
              <FaShieldAlt /> LOG IN TO ADMIN DASHBOARD
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default AdminLoginPage;