import { apiUrl } from "../config/api.js";
import React, { useState, useEffect } from "react";
import { User, Mail, Phone, Lock, GraduationCap, Building } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import axios from "axios";

const bachelorDegrees = [
  "Computer Science", "Mechanical Engineering", "Civil Engineering", "Electrical Engineering",
  "Electronics", "Chemical Engineering", "Biotechnology", "Physics", "Mathematics",
  "Economics", "Psychology", "Sociology", "History", "Philosophy", "Political Science",
  "English", "Chemistry", "Biology", "Statistics", "Finance"
];

const masterDegrees = [
  "MSc Computer Science", "MSc Physics", "MSc Chemistry", "MSc Mathematics", "MSc Biology",
  "MSc Statistics", "MBA", "MTech CS", "MTech Mechanical", "MTech Civil",
  "MTech Electrical", "MTech Electronics", "MA History", "MA English", "MA Psychology",
  "MA Sociology", "MA Economics", "MA Political Science", "MFA", "MCom"
];

export default function StudentSignup() {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    college: "",
    degree: "",
    startYear: "",
    endYear: "",
  });

  const [errors, setErrors] = useState({});
  const [degreeSelected, setDegreeSelected] = useState(false);

  // Auto-calculate end year based on degree
  useEffect(() => {
    if (form.startYear && form.degree) {
      let duration = 0;
      if (bachelorDegrees.includes(form.degree)) {
        duration = form.degree.toLowerCase().includes("engineering") ? 4 : 3;
      } else if (masterDegrees.includes(form.degree)) {
        duration = 2;
      }
      setForm(prev => ({ ...prev, endYear: Number(form.startYear) + duration }));
    } else {
      setForm(prev => ({ ...prev, endYear: "" }));
    }
  }, [form.startYear, form.degree]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    if (name === "degree" && value) setDegreeSelected(true);
  };

  // Validation
  const validate = () => {
    const temp = {};
    temp.name = form.name.length >= 3 ? "" : "Name must be at least 3 characters";
    temp.email = /^\S+@\S+\.edu$/.test(form.email) ? "" : "Email must end with .edu";
    temp.password = /^\d{4}$/.test(form.password) ? "" : "Password must be exactly 4 digits";
    temp.phone = /^\d{10}$/.test(form.phone) ? "" : "Phone must be 10 digits";
    temp.degree = form.degree ? "" : "Please select a degree";
    temp.startYear = form.startYear ? "" : "Please select start year";
    temp.college = form.college.trim().length > 0 ? "" : "College name is required";
    return temp;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const tempErrors = validate();
    setErrors(tempErrors);

    if (Object.values(tempErrors).every(x => x === "")) {
      try {
        // Always send a valid college_name to backend
        const res = await axios.post(apiUrl("/api/student/register"), {
          name: form.name,
          email: form.email,
          password: form.password,
          phone_no: form.phone,
          education: [
            {
              college_name: form.college.trim(),
              degree: form.degree,
              start_year: Number(form.startYear),
              end_year: Number(form.endYear),
              graduated: false
            }
          ]
        });

        toast.success(`Signup Successful! Student ID: ${res.data.student_id}`);
        setTimeout(() => navigate("/Login"), 1000);
      } catch (err) {
        console.error("Signup Error:", err.response?.data || err);
        setErrors({ submit: err.response?.data?.message || "Signup failed" });
      }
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
        <h2 className="text-3xl font-bold text-center mb-8 text-gray-800">Student Signup</h2>

        {errors.submit && <p className="text-red-500 text-center mb-4">{errors.submit}</p>}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Name */}
          <div className="relative">
            <User className="absolute top-3 left-3 text-gray-400" />
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={form.name}
              onChange={handleChange}
              className={`pl-10 pr-3 py-3 w-full border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 transition ${errors.name ? "border-red-500" : "border-gray-300"}`}
            />
            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
          </div>

          {/* Email */}
          <div className="relative">
            <Mail className="absolute top-3 left-3 text-gray-400" />
            <input
              type="email"
              name="email"
              placeholder="Email (.edu)"
              value={form.email}
              onChange={handleChange}
              className={`pl-10 pr-3 py-3 w-full border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 transition ${errors.email ? "border-red-500" : "border-gray-300"}`}
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
          </div>

          {/* Password */}
          <div className="relative">
            <Lock className="absolute top-3 left-3 text-gray-400" />
            <input
              type="password"
              name="password"
              placeholder="4-digit number"
              value={form.password}
              onChange={handleChange}
              className={`pl-10 pr-3 py-3 w-full border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 transition ${errors.password ? "border-red-500" : "border-gray-300"}`}
            />
            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
          </div>

          {/* Phone */}
          <div className="relative">
            <Phone className="absolute top-3 left-3 text-gray-400" />
            <input
              type="text"
              name="phone"
              placeholder="Phone Number"
              value={form.phone}
              onChange={handleChange}
              className={`pl-10 pr-3 py-3 w-full border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 transition ${errors.phone ? "border-red-500" : "border-gray-300"}`}
            />
            {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
          </div>

          {/* College */}
          <div className="relative">
            <Building className="absolute top-3 left-3 text-gray-400" />
            <input
              type="text"
              name="college"
              placeholder="College Name"
              value={form.college}
              onChange={handleChange}
              className={`pl-10 pr-3 py-3 w-full border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 transition ${errors.college ? "border-red-500" : "border-gray-300"}`}
            />
            {errors.college && <p className="text-red-500 text-sm mt-1">{errors.college}</p>}
          </div>

          {/* Degree */}
          <div className="relative">
            <GraduationCap className="absolute top-3 left-3 text-gray-400" />
            <select
              name="degree"
              value={form.degree}
              onChange={handleChange}
              className={`pl-10 pr-3 py-3 w-full border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 transition ${errors.degree ? "border-red-500" : "border-gray-300"}`}
            >
              <option value="">Select Degree</option>
              <optgroup label="Bachelor Degrees">
                {bachelorDegrees.map((deg, idx) => <option key={idx} value={deg}>{deg}</option>)}
              </optgroup>
              <optgroup label="Master Degrees">
                {masterDegrees.map((deg, idx) => <option key={idx} value={deg}>{deg}</option>)}
              </optgroup>
            </select>
            {errors.degree && <p className="text-red-500 text-sm mt-1">{errors.degree}</p>}
          </div>

          {/* Start Year */}
          <div>
            <select
              name="startYear"
              value={form.startYear}
              onChange={handleChange}
              disabled={!degreeSelected}
              className={`w-full border rounded-xl py-3 px-3 focus:outline-none focus:ring-2 focus:ring-blue-400 transition ${errors.startYear ? "border-red-500" : "border-gray-300"}`}
            >
              <option value="">Select Start Year</option>
              {Array.from({ length: currentYear - 2019 }, (_, i) => 2020 + i).map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            {errors.startYear && <p className="text-red-500 text-sm mt-1">{errors.startYear}</p>}
          </div>

          {/* End Year (readonly) */}
          <div>
            <input
              type="text"
              name="endYear"
              value={form.endYear}
              readOnly
              placeholder="End Year"
              className="w-full border-gray-300 border rounded-xl py-3 px-3 bg-gray-100 cursor-not-allowed"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-2xl shadow-lg transition transform hover:scale-105"
          >
            Register
          </button>

        </form>
      </motion.div>
    </div>
  );
}
