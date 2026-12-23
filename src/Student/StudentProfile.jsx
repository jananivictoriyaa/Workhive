import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  Mail,
  GraduationCap,
  Calendar,
  Award,
  BookOpen,
  Edit2,
  Save,
  X,
  Camera,
  Download,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import StudentHeader from "./StudentHeader";

export default function StudentProfile() {
  const [profile, setProfile] = useState({});
  const [education, setEducation] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [editBio, setEditBio] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [skillSearch, setSkillSearch] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [completedProjects, setCompletedProjects] = useState([]);
  const [downloadingCV, setDownloadingCV] = useState(false);
  const [averageRating, setAverageRating] = useState({ average: 0, count: 0 });
  
  // Payment modal state
  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [subscriptionPlan, setSubscriptionPlan] = useState(null); // Current subscription plan

  /* ---------------- FETCH DATA ---------------- */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const profileRes = await axios.get(
          apiUrl("/api/student-profile/me"),
          { withCredentials: true }
        );

        const studentData = profileRes.data.student || {};
        setProfile(studentData);
        setEditBio(studentData?.bio || "");
        setImagePreview(studentData?.profile_image || null);
        setEducation(profileRes.data.education || []);
        setSelectedSkills(
          profileRes.data.skills
            ? profileRes.data.skills
                .map((s) => s.skill_id || s._id)
                .filter(
                  (id) =>
                    id !== null &&
                    id !== undefined &&
                    String(id) !== "NaN" &&
                    !Number.isNaN(id)
                )
            : []
        );

        // Fetch average rating
        try {
          const ratingRes = await axios.get(
            apiUrl(`/api/ratings/student/${studentData.student_id}/average`),
            { withCredentials: true }
          );
          setAverageRating(ratingRes.data);
        } catch (ratingErr) {
          console.error("Failed to fetch rating:", ratingErr);
          setAverageRating({ average: 0, count: 0 });
        }

        // Fetch active subscription plan
        try {
          const subRes = await axios.get(
            apiUrl("/api/subscriptions/check-access"),
            { withCredentials: true }
          );
          setSubscriptionPlan(subRes.data.subscription); // e.g., "Basic", "Pro", "Premium"
        } catch (subErr) {
          console.error("Failed to fetch subscription:", subErr);
          setSubscriptionPlan(null); // Free tier
        }

        const skillsRes = await axios.get(
          apiUrl("/api/student-profile/skills/all"),
          { withCredentials: true }
        );
        setAllSkills(skillsRes.data || []);

        // Fetch completed projects for the student
        try {
          const projectsRes = await axios.get(
            apiUrl(`/api/project/student/${studentData.student_id}/completed`),
            { withCredentials: true }
          );
          console.log("Completed Projects:", projectsRes.data);
          setCompletedProjects(projectsRes.data || []);
        } catch (projErr) {
          console.error("Failed to fetch completed projects:", projErr);
          setCompletedProjects([]);
        }
      } catch (err) {
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  /* ---------------- IMAGE ---------------- */
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  /* ---------------- DOWNLOAD CV ---------------- */
  const downloadCV = async () => {
    try {
      setDownloadingCV(true);
      
      console.log("CV Data - Profile:", profile);
      console.log("CV Data - Completed Projects:", completedProjects);
      console.log("CV Data - Average Rating:", averageRating);
      console.log("CV Data - Education:", education);
      console.log("CV Data - Selected Skills:", selectedSkills);
      console.log("CV Data - All Skills:", allSkills);

      // Create a temporary div to hold the CV content
      const cvContainer = document.createElement("div");
      cvContainer.style.padding = "40px";
      cvContainer.style.width = "210mm"; // A4 width
      cvContainer.style.backgroundColor = "white";
      cvContainer.style.fontFamily = "Arial, sans-serif";
      cvContainer.style.lineHeight = "1.6";
      cvContainer.innerHTML = `
        <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px solid #4F46E5; padding-bottom: 20px;">
          <h1 style="margin: 0; font-size: 28px; color: #1F2937;">${profile.name || "Student"}</h1>
          <p style="margin: 5px 0; color: #6B7280; font-size: 14px;">${profile.email || ""}</p>
          ${
            averageRating.count > 0
              ? `<p style="margin: 5px 0; color: #F59E0B; font-size: 14px; font-weight: bold;">★ Rating: ${averageRating.average}/5.0</p>`
              : ""
          }
        </div>

        <div style="margin-bottom: 25px;">
          <h2 style="font-size: 16px; margin: 0 0 10px 0; color: #4F46E5; border-bottom: 2px solid #E5E7EB; padding-bottom: 5px;">BIO</h2>
          <p style="margin: 0; color: #374151; font-size: 13px;">${profile.bio || "No bio added"}</p>
        </div>

        <div style="margin-bottom: 25px;">
          <h2 style="font-size: 16px; margin: 0 0 10px 0; color: #4F46E5; border-bottom: 2px solid #E5E7EB; padding-bottom: 5px;">EDUCATION</h2>
          ${
            education.length > 0
              ? education
                  .map(
                    (edu) => `
            <div style="margin-bottom: 12px; padding-left: 10px; border-left: 3px solid #4F46E5;">
              <p style="margin: 0; font-weight: bold; color: #1F2937; font-size: 13px;">${
                edu.college_name || ""
              }</p>
              <p style="margin: 2px 0; color: #374151; font-size: 12px;">${edu.degree || ""}</p>
              <p style="margin: 2px 0; color: #6B7280; font-size: 11px;">${
                edu.start_year || ""
              } - ${edu.end_year || ""}</p>
            </div>
          `
                  )
                  .join("")
              : '<p style="color: #9CA3AF; font-size: 13px;">No education details added</p>'
          }
        </div>

        <div style="margin-bottom: 25px;">
          <h2 style="font-size: 16px; margin: 0 0 10px 0; color: #4F46E5; border-bottom: 2px solid #E5E7EB; padding-bottom: 5px;">SKILLS</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            ${
              selectedSkills.length > 0
                ? selectedSkills
                    .map((skillId) => {
                      const skill = allSkills.find(
                        (s) => (s.skill_id || s._id) === skillId
                      );
                      return skill
                        ? `<span style="background-color: #DBEAFE; color: #1E40AF; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: 500;">${skill.skill_name}</span>`
                        : "";
                    })
                    .join("")
                : '<p style="color: #9CA3AF; font-size: 13px;">No skills added</p>'
            }
          </div>
        </div>

        <div style="margin-bottom: 25px;">
          <h2 style="font-size: 16px; margin: 0 0 10px 0; color: #4F46E5; border-bottom: 2px solid #E5E7EB; padding-bottom: 5px;">COMPLETED PROJECTS</h2>
          ${
            completedProjects && completedProjects.length > 0
              ? completedProjects
                  .map(
                    (proj) => `
            <div style="margin-bottom: 12px; padding-left: 10px; border-left: 3px solid #10B981;">
              <p style="margin: 0; font-weight: bold; color: #1F2937; font-size: 13px;">${
                proj.title || "Untitled Project"
              }</p>
            </div>
          `
                  )
                  .join("")
              : '<p style="color: #9CA3AF; font-size: 13px;">No completed projects</p>'
          }
        </div>

        <div style="margin-top: 40px; text-align: center; color: #9CA3AF; font-size: 10px; border-top: 1px solid #E5E7EB; padding-top: 20px;">
          <p style="margin: 0;">Generated on ${new Date().toLocaleDateString("en-IN", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}</p>
        </div>
      `;

      document.body.appendChild(cvContainer);

      // Convert the container to canvas
      const canvas = await html2canvas(cvContainer, {
        scale: 2,
        backgroundColor: "#fff",
        useCORS: true,
        logging: false,
      });

      document.body.removeChild(cvContainer);

      // Create PDF from canvas
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      // Download the PDF
      pdf.save(`${profile.name || "Student"}_CV.pdf`);
      toast.success("CV downloaded successfully! ✅");
    } catch (error) {
      console.error("CV Download Error:", error);
      toast.error("Failed to download CV ❌");
    } finally {
      setDownloadingCV(false);
    }
  };

  /* ---------------- SKILLS ---------------- */
  const toggleSkill = (skillId) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId]
    );
  };

  /* ---------------- SAVE PROFILE ---------------- */
  const saveProfile = async () => {
    try {
      setSaving(true);

      const formData = new FormData();
      formData.append("bio", editBio);
      if (imageFile) formData.append("profile_image", imageFile);

      await axios.put(
        apiUrl("/api/student-profile/me"),
        formData,
        { withCredentials: true }
      );

      await axios.post(
        apiUrl("/api/student-profile/me/skills"),
        { skill_ids: selectedSkills },
        { withCredentials: true }
      );

      toast.success("Profile updated successfully");
      setProfile((prev) => ({
        ...prev,
        bio: editBio,
        profile_image: imagePreview,
      }));
      setIsEditing(false);
    } catch (err) {
      console.error("Save Profile Error:", err.response?.data || err.message);
      toast.error(err.response?.data?.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- SUBSCRIPTION WITH CARD PAYMENT ---------------- */
  const openPaymentModal = (plan) => {
    setSelectedPlan(plan);
    setPaymentModal(true);
    setCardNumber("");
    setExpiryDate("");
    setCvv("");
    setErrors({});
  };

  const validateCard = () => {
    const newErrors = {};

    // Card number validation (16 digits)
    const cardPattern = /^\d{16}$/;
    if (!cardPattern.test(cardNumber.replace(/\s/g, ""))) {
      newErrors.cardNumber = "Card number must be 16 digits";
    }

    // Expiry date validation (MM/YY format)
    const expiryPattern = /^(0[1-9]|1[0-2])\/\d{2}$/;
    if (!expiryPattern.test(expiryDate)) {
      newErrors.expiryDate = "Expiry date must be in MM/YY format";
    } else {
      // Check if card is not expired
      const [month, year] = expiryDate.split("/");
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear() % 100;
      const currentMonth = currentDate.getMonth() + 1;
      const expiryYear = parseInt(year);
      const expiryMonth = parseInt(month);

      if (expiryYear < currentYear || (expiryYear === currentYear && expiryMonth < currentMonth)) {
        newErrors.expiryDate = "Card has expired";
      }
    }

    // CVV validation (3 or 4 digits)
    const cvvPattern = /^\d{3,4}$/;
    if (!cvvPattern.test(cvv)) {
      newErrors.cvv = "CVV must be 3 or 4 digits";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePayment = async () => {
    if (!validateCard()) return;

    try {
      setIsProcessing(true);

      if (!profile.student_id) {
        toast.error("Student ID not found. Please refresh and try again.");
        return;
      }

      const planPrices = { Basic: 1000, Pro: 2000, Premium: 3000 };
      const amount = planPrices[selectedPlan] || 0;

      console.log("Sending payment data:", {
        studentId: profile.student_id,
        plan: selectedPlan,
        amount,
        cardNumber,
        expiryDate,
        cvv,
      });

      const res = await axios.post(
        apiUrl("/api/subscriptions/process-payment"),
        {
          studentId: profile.student_id,
          plan: selectedPlan,
          amount,
          cardNumber,
          expiryDate,
          cvv,
        },
        { withCredentials: true }
      );

      toast.success(res.data.message);
      setPaymentModal(false);
      
      // Update profile subscription
      setProfile((prev) => ({
        ...prev,
        subscription_plan: selectedPlan,
      }));
    } catch (err) {
      console.error("Payment Error Full:", err);
      console.error("Response Data:", err.response?.data);
      console.error("Response Status:", err.response?.status);
      toast.error(err.response?.data?.message || "Payment failed");
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading Profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <StudentHeader />
      <Toaster position="top-right" />

      <div className="pt-32 pb-12 px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {/* LEFT */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-lg text-center relative">
              {isEditing ? (
                <button
                  onClick={() => setIsEditing(false)}
                  className="absolute top-4 right-4 text-red-500"
                >
                  <X />
                </button>
              ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="absolute top-4 right-4 text-blue-500"
                >
                  <Edit2 />
                </button>
              )}

              <div className="relative w-32 h-32 mx-auto mb-4">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Profile"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
                    <span className="text-4xl font-bold text-white">
                      {profile.name ? profile.name.charAt(0).toUpperCase() : 'S'}
                    </span>
                  </div>
                )}

                {isEditing && (
                  <label className="absolute bottom-0 right-0 bg-blue-600 p-2 rounded-full text-white cursor-pointer">
                    <Camera size={16} />
                    <input type="file" hidden onChange={handleImageChange} />
                  </label>
                )}
              </div>

              <h2 className="text-2xl font-bold">{profile.name}</h2>
              <p className="text-gray-500 flex justify-center gap-2 mt-1">
                <Mail size={16} /> {profile.email}
              </p>
              
              {/* Status and Subscription Badges */}
              <div className="flex gap-2 justify-center mt-3 flex-wrap">
                {profile.account_status === "blocked" ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-red-100 text-red-700">
                    🚫 Blocked
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-green-100 text-green-700">
                    ✓ Active
                  </span>
                )}
                
                {subscriptionPlan && subscriptionPlan !== "Basic" ? (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                    subscriptionPlan === "Pro"
                      ? "bg-purple-100 text-purple-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}>
                    {subscriptionPlan}
                  </span>
                ) : subscriptionPlan === "Basic" ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-blue-100 text-blue-700">
                    Basic
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-gray-100 text-gray-700">
                    Free
                  </span>
                )}
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-lg">
              <h3 className="font-bold flex items-center gap-2 mb-3">
                <BookOpen /> Bio
              </h3>
              {isEditing ? (
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  rows={4}
                  className="w-full border rounded-xl p-3"
                />
              ) : (
                <p className="text-gray-600">{profile.bio || "No bio added"}</p>
              )}
            </div>

            {/* ---------------- SUBSCRIPTION & DOWNLOAD CV BUTTONS ---------------- */}
            <div className="bg-white p-6 rounded-3xl shadow-lg">
              <h3 className="font-bold mb-4">Subscribe to a Plan</h3>
              <div className="flex flex-col gap-3">
                {["Basic", "Pro", "Premium"].map((plan) => (
                  <button
                    key={plan}
                    onClick={() => openPaymentModal(plan)}
                    className="px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition"
                  >
                    {plan} Plan - ₹
                    {plan === "Basic"
                      ? 1000
                      : plan === "Pro"
                      ? 2000
                      : 3000}
                  </button>
                ))}
              </div>
            </div>

            {/* Download CV Button */}
            <button
              onClick={downloadCV}
              disabled={downloadingCV}
              className={`w-full px-6 py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition ${
                downloadingCV
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-green-500 to-green-600 hover:shadow-lg"
              }`}
            >
              <Download size={18} />
              {downloadingCV ? "Generating CV..." : "Download CV"}
            </button>
          </div>

          {/* RIGHT */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white p-8 rounded-3xl shadow-lg">
              <h3 className="font-bold flex gap-2 mb-6">
                <GraduationCap /> Education
              </h3>
              {education.map((edu) => (
                <div key={edu.education_id} className="border-l-4 pl-4 mb-4">
                  <h4 className="font-semibold">{edu.college_name}</h4>
                  <p className="text-blue-600">{edu.degree}</p>
                  <p className="text-sm text-gray-500 flex gap-1">
                    <Calendar size={14} /> {edu.start_year} - {edu.end_year}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-lg">
              <h3 className="font-bold flex gap-2 mb-4">
                <Award /> Skills
              </h3>

              <div className="flex flex-wrap gap-2 mb-4">
                {selectedSkills.length > 0 ? (
                  selectedSkills.map((skillId) => {
                    const skill = allSkills.find(
                      (s) => (s.skill_id || s._id) === skillId
                    );
                    if (!skill) return null;
                    return (
                      <span
                        key={skillId}
                        className="px-4 py-2 rounded-full bg-blue-100 text-blue-700 flex items-center gap-2"
                      >
                        {skill.skill_name}
                        {isEditing && (
                          <button
                            onClick={() => toggleSkill(skillId)}
                            className="hover:text-red-600"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </span>
                    );
                  })
                ) : (
                  <p className="text-gray-500">No skills added yet.</p>
                )}
              </div>

              {isEditing && (
                <div className="relative mb-4">
                  <input
                    type="text"
                    placeholder="Search skills..."
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {skillSearch && (
                    <div className="absolute z-10 w-full bg-white border rounded-xl shadow-lg mt-1 max-h-40 overflow-y-auto">
                      {allSkills
                        .filter(
                          (s) =>
                            s.skill_name
                              .toLowerCase()
                              .includes(skillSearch.toLowerCase()) &&
                            !selectedSkills.includes(s.skill_id || s._id)
                        )
                        .map((s) => {
                          const id = s.skill_id || s._id;
                          return (
                            <div
                              key={id}
                              onClick={() => {
                                toggleSkill(id);
                                setSkillSearch("");
                              }}
                              className="p-3 hover:bg-blue-50 cursor-pointer"
                            >
                              {s.skill_name}
                            </div>
                          );
                        })}
                      {allSkills.filter(
                        (s) =>
                          s.skill_name
                            .toLowerCase()
                            .includes(skillSearch.toLowerCase()) &&
                          !selectedSkills.includes(s.skill_id || s._id)
                      ).length === 0 && (
                        <div className="p-3 text-gray-400 text-sm">
                          No matching skills found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {isEditing && (
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="mt-6 flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-xl"
                >
                  <Save size={16} /> {saving ? "Saving..." : "Save Changes"}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Payment Modal */}
      {paymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-8 w-96 shadow-2xl"
          >
            <h2 className="text-2xl font-bold mb-4 text-blue-700">
              Subscribe to {selectedPlan}
            </h2>

            <div className="mb-4 p-4 bg-blue-50 rounded-lg">
              <p className="font-medium">Amount:</p>
              <p className="text-3xl font-bold text-blue-600">
                ₹{["Basic", "Pro", "Premium"].reduce(
                  (acc, plan) =>
                    plan === selectedPlan
                      ? plan === "Basic"
                        ? 1000
                        : plan === "Pro"
                        ? 2000
                        : 3000
                      : acc
                )}
              </p>
            </div>

            {/* Card Details Form */}
            <div className="space-y-4">
              {/* Card Number */}
              <div>
                <label className="block font-semibold mb-2">Card Number</label>
                <input
                  type="text"
                  placeholder="Enter 16-digit card number"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, "").slice(0, 16))}
                  maxLength={16}
                  className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {errors.cardNumber && (
                  <p className="text-red-600 text-sm mt-1">{errors.cardNumber}</p>
                )}
              </div>

              {/* Expiry Date */}
              <div>
                <label className="block font-semibold mb-2">Expiry Date</label>
                <input
                  type="text"
                  placeholder="MM/YY"
                  value={expiryDate}
                  onChange={(e) => {
                    let value = e.target.value.replace(/\D/g, "");
                    if (value.length >= 2) {
                      value = value.slice(0, 2) + "/" + value.slice(2, 4);
                    }
                    setExpiryDate(value);
                  }}
                  maxLength={5}
                  className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {errors.expiryDate && (
                  <p className="text-red-600 text-sm mt-1">{errors.expiryDate}</p>
                )}
              </div>

              {/* CVV */}
              <div>
                <label className="block font-semibold mb-2">CVV</label>
                <input
                  type="text"
                  placeholder="3 or 4 digits"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  maxLength={4}
                  className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {errors.cvv && (
                  <p className="text-red-600 text-sm mt-1">{errors.cvv}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setPaymentModal(false)}
                className="px-4 py-2 rounded-lg bg-gray-300 hover:bg-gray-400"
              >
                Cancel
              </button>
              <button
                onClick={handlePayment}
                disabled={isProcessing}
                className={`px-6 py-2 rounded-lg text-white font-semibold ${
                  isProcessing
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {isProcessing ? "Processing..." : `Pay ₹${["Basic", "Pro", "Premium"].reduce(
                  (acc, plan) =>
                    plan === selectedPlan
                      ? plan === "Basic"
                        ? 1000
                        : plan === "Pro"
                        ? 2000
                        : 3000
                      : acc
                )}`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}