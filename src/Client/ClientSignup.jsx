import { apiUrl } from "../config/api.js";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { User, Mail, Lock, Phone, Building } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import axios from "axios";

export default function ClientSignup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    client_type: "individual",
    company_name: "",
    industry_type: "",
    company_address: "",
    company_description: "",
    company_size: "small",
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // ---------------- Basic Validations ----------------
    if (form.name.length < 3) return setError("Name must be at least 3 characters");
    if (!form.email.includes("@")) return setError("Email must contain '@'");
    if (!/^\d{4}$/.test(form.password)) return setError("Password must be exactly 4 digits");
    if (!/^\d{10}$/.test(form.phone)) return setError("Phone number must be 10 digits");

    if (form.client_type !== "individual") {
      if (!form.company_name) return setError("Company name is required");
      if (!form.industry_type) return setError("Industry type is required");
    }

    try {
      // Build payload
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        client_type: form.client_type,
      };

      if (form.client_type !== "individual") {
        payload.company_name = form.company_name;
        payload.industry_type = form.industry_type;
        payload.company_address = form.company_address;
        payload.company_description = form.company_description;
        payload.company_size = form.company_size;
      }

      const res = await axios.post(apiUrl("/api/client/register"), payload);

      toast.success(`Signup Successful! Client ID: ${res.data.client_id}`);
      setTimeout(() => navigate("/Login"), 1000);

    } catch (err) {
      console.error("Signup Error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Signup failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <Toaster position="top-right" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white shadow-2xl rounded-3xl p-10 w-full max-w-lg"
      >
        <h2 className="text-3xl font-bold text-center mb-8 text-gray-800">
          Client Signup
        </h2>

        {error && <p className="text-red-500 text-center mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Client Type */}
          <div>
            <label className="text-gray-700 font-medium">Client Type</label>
            <select
              name="client_type"
              value={form.client_type}
              onChange={handleChange}
              className="w-full border rounded-xl p-3 mt-2 bg-gray-50 outline-none"
            >
              <option value="individual">Individual</option>
              <option value="sole_proprietor">Sole Proprietor</option>
              <option value="company">Company</option>
            </select>
          </div>

          {/* Name */}
          <div>
            <label className="text-gray-700 font-medium">Full Name</label>
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl p-3 bg-gray-50 mt-2">
              <User size={20} className="text-gray-500" />
              <input
                type="text"
                name="name"
                placeholder="Enter your full name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="text-gray-700 font-medium">Email</label>
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl p-3 bg-gray-50 mt-2">
              <Mail size={20} className="text-gray-500" />
              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="text-gray-700 font-medium">Password</label>
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl p-3 bg-gray-50 mt-2">
              <Lock size={20} className="text-gray-500" />
              <input
                type="password"
                name="password"
                placeholder="4-digit number"
                value={form.password}
                onChange={handleChange}
                required
                className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className="text-gray-700 font-medium">Phone Number</label>
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl p-3 bg-gray-50 mt-2">
              <Phone size={20} className="text-gray-500" />
              <input
                type="text"
                name="phone"
                placeholder="10-digit number"
                value={form.phone}
                onChange={handleChange}
                required
                className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          {/* Company Info */}
          {form.client_type !== "individual" && (
            <>
              <div>
                <label className="text-gray-700 font-medium">Company Name</label>
                <div className="flex items-center gap-3 border border-gray-300 rounded-xl p-3 bg-gray-50 mt-2">
                  <Building size={20} className="text-gray-500" />
                  <input
                    type="text"
                    name="company_name"
                    placeholder="Company Name"
                    value={form.company_name}
                    onChange={handleChange}
                    required
                    className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-700 font-medium">Industry Type</label>
                <select
                  name="industry_type"
                  value={form.industry_type}
                  onChange={handleChange}
                  required
                  className="w-full border rounded-xl p-3 mt-2"
                >
                  <option value="">Select Industry Type</option>
                  <option value="IT / Software">IT / Software</option>
                  <option value="Finance / Banking">Finance / Banking</option>
                  <option value="Healthcare / Pharma">Healthcare / Pharma</option>
                  <option value="Education / Training">Education / Training</option>
                  <option value="Manufacturing / Engineering">Manufacturing / Engineering</option>
                  <option value="Retail / E-commerce">Retail / E-commerce</option>
                  <option value="Consulting / Services">Consulting / Services</option>
                  <option value="Others">Others</option>
                </select>
              </div>

              <div>
                <label className="text-gray-700 font-medium">Company Address</label>
                <input
                  type="text"
                  name="company_address"
                  placeholder="Address (optional)"
                  value={form.company_address}
                  onChange={handleChange}
                  className="w-full border rounded-xl p-3 mt-2"
                />
              </div>

              <div>
                <label className="text-gray-700 font-medium">Company Description</label>
                <textarea
                  name="company_description"
                  placeholder="Description (optional)"
                  value={form.company_description}
                  onChange={handleChange}
                  className="w-full border rounded-xl p-3 mt-2"
                />
              </div>

              <div>
                <label className="text-gray-700 font-medium">Company Size</label>
                <select
                  name="company_size"
                  value={form.company_size}
                  onChange={handleChange}
                  className="w-full border rounded-xl p-3 mt-2"
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
              </div>
            </>
          )}

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-2xl shadow-lg transition transform hover:scale-105"
          >
            Signup
          </button>

          <p className="text-center text-gray-600 mt-4">
            Already have an account?{" "}
            <span
              className="text-blue-600 cursor-pointer hover:underline"
              onClick={() => navigate("/Login")}
            >
              Login
            </span>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
