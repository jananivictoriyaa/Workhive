import { apiUrl } from "../config/api.js";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import axios from "axios";
import { X } from "lucide-react";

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
    project_type: "individual",
  });

  const [errors, setErrors] = useState({});
  const [skillsOptions, setSkillsOptions] = useState([]);
  const [skillSearch, setSkillSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientStatus, setClientStatus] = useState(null); // Account status (active/blocked)
  const [clientSubscription, setClientSubscription] = useState(null); // Subscription status
  const [isAuthenticated, setIsAuthenticated] = useState(null); // null = loading, true = authenticated, false = not authenticated

  /* ================= CHECK AUTHENTICATION ON MOUNT ================= */
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await axios.get(apiUrl("/api/client/me"), {
          withCredentials: true,
        });
        setIsAuthenticated(true);
        setClientStatus(res.data?.account_status || "active");
      } catch (err) {
        console.error("Authentication failed:", err);
        setIsAuthenticated(false);
        toast.error("Please login first");
        setTimeout(() => navigate("/ClientSignup"), 1500);
      }
    };

    checkAuth();
  }, [navigate]);

  /* ================= FETCH SKILLS & CLIENT SUBSCRIPTION ================= */
  useEffect(() => {
    // Only fetch if authenticated
    if (isAuthenticated !== true) return;

    const fetchSkills = async () => {
      try {
        const res = await axios.get(apiUrl("/api/skills"), {
          withCredentials: true,
        });
        setSkillsOptions(res.data.skills || []);
      } catch (err) {
        toast.error("Failed to load skills");
      }
    };

    const fetchClientSubscription = async () => {
      try {
        const res = await axios.get(apiUrl("/api/subscriptions/client-access"), {
          withCredentials: true,
        });
        setClientSubscription(res.data);
      } catch (err) {
        console.error("Failed to fetch subscription:", err);
        setClientSubscription({ hasAccess: false, subscriptionPlan: "free" });
      }
    };
    
    fetchSkills();
    fetchClientSubscription();
  }, [isAuthenticated]);

  /* ================= WORD COUNT HELPER ================= */
  const countWords = (text) => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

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
        const wordCount = countWords(value);
        if (wordCount < 25) return `Minimum 25 words required (${wordCount} written)`;
        if (wordCount > 200) return `Maximum 200 words allowed (${wordCount} written)`;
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

  /* ================= HANDLERS ================= */

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value),
    }));
  };

  const toggleSkill = (skill) => {
    const exists = form.skills_required.find(
      (s) => s.skill_id === skill.skill_id
    );

    if (exists) {
      setForm((prev) => ({
        ...prev,
        skills_required: prev.skills_required.filter(
          (s) => s.skill_id !== skill.skill_id
        ),
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        skills_required: [...prev.skills_required, skill],
      }));
      setErrors((prev) => ({ ...prev, skills_required: "" }));
    }

    setSkillSearch("");
  };

  /* ================= SUBMIT ================= */

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent double submission
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Check if client is blocked
    if (clientStatus === "blocked") {
      toast.error("You're blocked, you can't post projects");
      setIsSubmitting(false);
      return;
    }

    // Check if client has subscription to post projects
    // ✅ REQUIREMENT: Minimum Basic subscription needed for posting projects
    // ✅ PRIVILEGE: Premium includes all Basic privileges + premium features
    if (!clientSubscription?.hasAccess) {
      toast.error(clientSubscription?.message || "Minimum Basic subscription required to post projects");
      setIsSubmitting(false);
      return;
    }

    const newErrors = {
      title: validateField("title", form.title),
      description: validateField("description", form.description),
      skills_required: validateField(
        "skills_required",
        form.skills_required
      ),
      budget: validateField("budget", form.budget),
      deadline: validateField("deadline", form.deadline),

    };

    setErrors(newErrors);
    if (Object.values(newErrors).some((err) => err)) {
      setIsSubmitting(false);
      return;
    }

    try {
      const payload = {
        title: form.title,
        description: form.description,
        skills_required: form.skills_required.map((s) => s.skill_id),
        budget: parseInt(form.budget, 10),
        deadline: new Date(form.deadline).toISOString(),
        project_type: form.project_type,
      };

      console.log("📤 FORM STATE BEFORE SEND:", form);
      console.log("📤 Sending payload:", payload);
      console.log("📤 project_type value:", form.project_type);
      console.log("📤 typeof project_type:", typeof form.project_type);

      await axios.post(
        apiUrl("/api/project/add"),
        payload,
        { withCredentials: true }
      );

      toast.success("Project posted successfully");
      setTimeout(() => navigate("/ClientHome"), 1000);
    } catch (err) {
      console.error("❌ Project creation error:", {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message
      });

      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message;

      toast.error(serverMessage || "Failed to post project");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Toaster position="top-right" />
      <Header />

      {/* LOADING STATE */}
      {isAuthenticated === null && (
        <section className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-lg text-gray-600">Checking authentication...</p>
          </div>
        </section>
      )}

      {/* NOT AUTHENTICATED */}
      {isAuthenticated === false && (
        <section className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-lg text-red-600">Please login to create a project</p>
          </div>
        </section>
      )}

      {/* MAIN FORM - Only show if authenticated */}
      {isAuthenticated === true && (
        <section className="pt-20 pb-8 px-6 max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white shadow-2xl rounded-3xl p-8 border"
        >
          <form
            onSubmit={handleSubmit}
            className="grid md:grid-cols-2 gap-6"
          >
            {/* TITLE */}
            <div>
              <label className="font-medium">Project Title</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                className="w-full border-2 rounded-2xl p-3 mt-2"
              />
              {errors.title && (
                <p className="text-red-500 text-sm">{errors.title}</p>
              )}
            </div>

            {/* BUDGET */}
            <div>
              <label className="font-medium">Budget (₹)</label>
              <input
                type="number"
                name="budget"
                step="1"
                min="1"
                value={form.budget}
                onChange={handleChange}
                className="w-full border-2 rounded-2xl p-3 mt-2"
              />
              {errors.budget && (
                <p className="text-red-500 text-sm">{errors.budget}</p>
              )}
            </div>

            {/* DESCRIPTION */}
            <div className="md:col-span-2">
              <label className="font-medium">Description</label>
              <textarea
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                className="w-full border-2 rounded-2xl p-3 mt-2"
                placeholder="Describe your project (25-200 words)"
              />
              <div className="flex items-center justify-between mt-2">
                <div>
                  {errors.description && (
                    <p className="text-red-500 text-sm">
                      {errors.description}
                    </p>
                  )}
                </div>
                <span className={`text-sm font-medium ${
                  form.description === "" ? "text-gray-400" :
                  countWords(form.description) < 25 ? "text-orange-600" :
                  countWords(form.description) > 200 ? "text-red-600" :
                  "text-green-600"
                }`}>
                  {countWords(form.description)} / 25-200 words
                </span>
              </div>
            </div>

            {/* SKILLS */}
            <div className="relative md:col-span-2">
              <label className="font-medium">Skills Required</label>

              <div className="flex flex-wrap gap-2 mt-2">
                {form.skills_required.map((skill) => (
                  <span
                    key={skill.skill_id}
                    className="px-4 py-2 rounded-full bg-blue-100 text-blue-700 flex items-center gap-2 text-sm"
                  >
                    {skill.skill_name}
                    <button
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className="hover:text-red-600"
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>

              <input
                type="text"
                placeholder="Search skills..."
                value={skillSearch}
                onChange={(e) =>
                  setSkillSearch(e.target.value)
                }
                className="w-full border rounded-xl p-3 mt-3"
              />

              {skillSearch && (
                <div className="absolute z-10 w-full bg-white border rounded-xl shadow-lg mt-1 max-h-40 overflow-y-auto">
                  {skillsOptions
                    .filter(
                      (s) =>
                        s.skill_name
                          .toLowerCase()
                          .includes(
                            skillSearch.toLowerCase()
                          ) &&
                        !form.skills_required.some(
                          (sel) =>
                            sel.skill_id === s.skill_id
                        )
                    )
                    .map((s) => (
                      <div
                        key={s.skill_id}
                        onClick={() => toggleSkill(s)}
                        className="p-3 hover:bg-blue-50 cursor-pointer"
                      >
                        {s.skill_name}
                      </div>
                    ))}
                </div>
              )}

              {errors.skills_required && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.skills_required}
                </p>
              )}
            </div>

            {/* DEADLINE */}
            <div>
              <label className="font-medium">Deadline</label>
              <input
                type="date"
                name="deadline"
                value={form.deadline}
                onChange={handleChange}
                className="w-full border-2 rounded-2xl p-3 mt-2"
              />
              {errors.deadline && (
                <p className="text-red-500 text-sm">
                  {errors.deadline}
                </p>
              )}
            </div>

            {/* PROJECT TYPE */}
            <div>
              <label className="font-medium">Project Type</label>
              <select
                name="project_type"
                value={form.project_type}
                onChange={handleChange}
                className="w-full border-2 rounded-2xl p-3 mt-2"
              >
                <option value="individual">Individual</option>
                <option value="team">Team (Max 3 members)</option>
              </select>
            </div>

            {/* BUTTON */}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`md:col-span-2 w-full py-3 rounded-2xl font-semibold transition-all ${
                isSubmitting
                  ? "bg-gray-400 cursor-not-allowed text-gray-200"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              {isSubmitting ? "Creating Project..." : "Post Project"}
            </button>
          </form>
        </motion.div>
      </section>
      )}

      <Footer />
    </div>
  );
}