import { apiUrl } from "../config/api.js";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Lock, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import axios from "axios";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student"); // default role
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ---------- Frontend Validation ----------
    if (!email.includes("@")) {
      setError("Email must contain '@'");
      return;
    }

    if (!/^[0-9]{4}$/.test(password)) {
      setError("Password must be exactly 4 digits");
      return;
    }

    if (!role) {
      setError("Please select a role");
      return;
    }

    setError("");

    try {
      const res = await axios.post(
        apiUrl("/api/auth/login"),
        { email, password, role },
        { withCredentials: true }
      );

      toast.success(res.data.message);

      // ---------- Store User ID in Session Storage ----------
      sessionStorage.setItem("user_id", res.data.userId);
      sessionStorage.setItem("role", res.data.role);

      // ---------- Navigate Based on Role ----------
      setTimeout(() => {
        if (res.data.role === "student") {
          navigate("/StudentHome");
        } else if (res.data.role === "client") {
          navigate("/ClientHome");
        }
      }, 1000);

    } catch (err) {
      console.error("Login Error:", err);
      setError(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <Toaster position="top-right" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white shadow-xl rounded-2xl p-8 w-full max-w-md"
      >
        <h2 className="text-3xl font-bold text-center mb-6 text-gray-800">
          Login
        </h2>

        {error && <p className="text-red-500 text-center mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* -------- Role Selection -------- */}
          <div>
            <label className="text-gray-700 font-medium">Login as</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full border rounded-xl p-3 mt-1 bg-gray-50 outline-none"
            >
              <option value="student">Student</option>
              <option value="client">Client</option>
            </select>
          </div>

          {/* -------- Email -------- */}
          <div>
            <label className="text-gray-700 font-medium">Email</label>
            <div className="flex items-center gap-2 border rounded-xl p-3 bg-gray-50 mt-1">
              <User size={20} className="text-gray-500" />
              <input
                type="email"
                className="w-full bg-transparent outline-none"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {/* -------- Password -------- */}
          <div>
            <label className="text-gray-700 font-medium">Password</label>
            <div className="flex items-center gap-2 border rounded-xl p-3 bg-gray-50 mt-1">
              <Lock size={20} className="text-gray-500" />
              <input
                type="password"
                className="w-full bg-transparent outline-none"
                placeholder="4-digit PIN"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={4}
                required
              />
            </div>
          </div>

          {/* -------- Submit Button -------- */}
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition shadow-md"
          >
            Login
          </button>

          {/* -------- Signup Cards -------- */}
          <div className="mt-6">
            <p className="text-center text-gray-600 mb-3">New to the platform?</p>

            <div className="grid gap-4">
              <div
                className="p-5 border rounded-2xl cursor-pointer hover:shadow-md hover:bg-gray-50 transition flex items-start gap-4"
                onClick={() => navigate("/ClientSignup")}
              >
                <div className="text-3xl">💼</div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Hire a Talent
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Post projects and hire skilled students.
                  </p>
                </div>
              </div>

              <div
                className="p-5 border rounded-2xl cursor-pointer hover:shadow-md hover:bg-gray-50 transition flex items-start gap-4"
                onClick={() => navigate("/StudentSignup")}
              >
                <div className="text-3xl">🚀</div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Offer Your Skills
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Find freelance opportunities and earn.
                  </p>
                </div>
              </div>
            </div>
          </div>

        </form>
      </motion.div>
    </div>
  );
}
