import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import axios from "axios";

/* 🔹 IMPORT HEADER & FOOTER */
import Header from "./ClientHeader";
import Footer from "../Admin/Footer";

export default function ClientProjects() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    skills_required: [],
    budget: "",
    deadline: "",
  });

  const [errors, setErrors] = useState({});
  const [skillsOptions, setSkillsOptions] = useState([]);

  /* ================= FETCH SKILLS ================= */
  useEffect(() => {
    const fetchSkills = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/skills", {
          withCredentials: true,
        });
        setSkillsOptions(res.data.skills.map((s) => s.skill_name));
      } catch (err) {
        console.error("Failed to fetch skills:", err);
        toast.error("Failed to load skills from server");
      }
    };
    fetchSkills();
  }, []);

  /* ================= VALIDATION ================= */
  const validateField = (name, value) => {
    const today = new Date();
    switch (name) {
      case "title":
        if (!value) return "Title is required";
        if (value.length > 40) return "Max 40 characters allowed";
        return "";
      case "description":
        if (!value) return "Description is required";
        if (value.length < 25 || value.length > 120)
          return "Must be 25–120 characters";
        return "";
      case "budget":
        if (!value) return "Budget is required";
        if (isNaN(value) || Number(value) <= 0)
          return "Budget must be > 0";
        return "";
      case "deadline":
        if (!value) return "Deadline is required";
        if (new Date(value) < today.setHours(0, 0, 0, 0))
          return "Deadline cannot be in the past";
        return "";
      case "skills_required":
        if (form.skills_required.length === 0)
          return "Add at least one skill";
        return "";
      default:
        return "";
    }
  };

  /* ================= INPUT HANDLERS ================= */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const addSkill = (skill) => {
    if (!form.skills_required.includes(skill)) {
      setForm((prev) => ({
        ...prev,
        skills_required: [...prev.skills_required, skill],
      }));
      setErrors((prev) => ({ ...prev, skills_required: "" }));
    }
  };

  const removeSkill = (skill) => {
    const updated = form.skills_required.filter((s) => s !== skill);
    setForm((prev) => ({ ...prev, skills_required: updated }));
    if (updated.length === 0)
      setErrors((prev) => ({
        ...prev,
        skills_required: "Add at least one skill",
      }));
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {
      title: validateField("title", form.title),
      description: validateField("description", form.description),
      skills_required: validateField("skills_required", form.skills_required),
      budget: validateField("budget", form.budget),
      deadline: validateField("deadline", form.deadline),
    };

    setErrors(newErrors);
    if (Object.values(newErrors).some((err) => err)) return;

    try {
      const res = await axios.post(
        "http://localhost:5000/api/project/add",
        form,
        { withCredentials: true }
      );
      toast.success(res.data.message || "Project posted successfully");
      setForm({
        title: "",
        description: "",
        skills_required: [],
        budget: "",
        deadline: "",
      });
      setTimeout(() => navigate("/ClientHome"), 1000);
    } catch (err) {
      console.error("Project Post Error:", err);
      toast.error(err.response?.data?.message || "Failed to post project");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Toaster position="top-right" />

      {/* 🔹 HEADER COMPONENT */}
      <Header />

      {/* ================= FORM SECTION ================= */}
      <section className="pt-32 pb-16 px-6 max-w-4xl mx-auto flex-grow">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white shadow-2xl rounded-3xl p-10 border border-gray-200"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <label className="font-medium">Project Title</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                className={`w-full border-2 rounded-2xl p-3 mt-2 ${
                  errors.title ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.title && (
                <p className="text-red-500 text-sm mt-1">{errors.title}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="font-medium">Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={5}
                className={`w-full border-2 rounded-2xl p-3 mt-2 ${
                  errors.description ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.description && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.description}
                </p>
              )}
            </div>

            {/* Skills */}
            <div>
              <label className="font-medium">Skills Required</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {form.skills_required.map((s) => (
                  <span
                    key={s}
                    onClick={() => removeSkill(s)}
                    className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full cursor-pointer"
                  >
                    {s} ×
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                {skillsOptions
                  .filter((s) => !form.skills_required.includes(s))
                  .map((s) => (
                    <span
                      key={s}
                      onClick={() => addSkill(s)}
                      className="bg-gray-200 px-3 py-1 rounded-full cursor-pointer hover:bg-blue-100"
                    >
                      {s}
                    </span>
                  ))}
              </div>

              {errors.skills_required && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.skills_required}
                </p>
              )}
            </div>

            {/* Budget */}
            <div>
              <label className="font-medium">Budget (₹)</label>
              <input
                type="number"
                name="budget"
                value={form.budget}
                onChange={handleChange}
                className={`w-full border-2 rounded-2xl p-3 mt-2 ${
                  errors.budget ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.budget && (
                <p className="text-red-500 text-sm mt-1">{errors.budget}</p>
              )}
            </div>

            {/* Deadline */}
            <div>
              <label className="font-medium">Deadline</label>
              <input
                type="date"
                name="deadline"
                value={form.deadline}
                onChange={handleChange}
                className={`w-full border-2 rounded-2xl p-3 mt-2 ${
                  errors.deadline ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.deadline && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.deadline}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-semibold"
            >
              Post Project
            </button>
          </form>
        </motion.div>
      </section>

      {/* 🔹 FOOTER COMPONENT */}
      <Footer />
    </div>
  );
}
