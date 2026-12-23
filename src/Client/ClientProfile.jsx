import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  Mail,
  Building2,
  Calendar,
  Award,
  Edit2,
  Save,
  X,
  Camera,
  MapPin,
  Briefcase,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import ClientHeader from "./ClientHeader";

export default function ClientProfile() {
  const [profile, setProfile] = useState({});
  const [companyDetails, setCompanyDetails] = useState(null);
  const [completedProjects, setCompletedProjects] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Payment modal state
  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [subscriptionPlan, setSubscriptionPlan] = useState(null);

  /* ---------------- FETCH DATA ---------------- */
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch client profile
        const profileRes = await axios.get(
          apiUrl("/api/client-profile/me"),
          { withCredentials: true }
        );

        setProfile(profileRes.data.client || {});
        setImagePreview(profileRes.data.client?.profile_image || null);

        // Fetch company details if client_type is company
        if (profileRes.data.client?.client_type === "company") {
          try {
            const companyRes = await axios.get(
              apiUrl("/api/client-profile/company"),
              { withCredentials: true }
            );
            setCompanyDetails(companyRes.data.company || null);
          } catch (companyErr) {
            console.error("Failed to fetch company details:", companyErr);
          }
        }

        // Fetch subscription plan
        try {
          const subRes = await axios.get(
            apiUrl("/api/subscriptions/client-access"),
            { withCredentials: true }
          );
          setSubscriptionPlan(subRes.data.hasSubscription ? subRes.data.subscriptionPlan : null);
        } catch (subErr) {
          console.error("Failed to fetch subscription:", subErr);
          setSubscriptionPlan(null);
        }

        // Fetch completed projects
        try {
          const projectsRes = await axios.get(
            apiUrl("/api/client-profile/completed"),
            { withCredentials: true }
          );
          setCompletedProjects(projectsRes.data.projects || []);
        } catch (projErr) {
          console.error("Failed to fetch completed projects:", projErr);
        }
      } catch (err) {
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  /* ---------------- IMAGE HANDLING ---------------- */
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  /* ---------------- SAVE PROFILE ---------------- */
  const saveProfile = async () => {
    try {
      setSaving(true);

      const formData = new FormData();
      if (imageFile) formData.append("profile_image", imageFile);

      await axios.put(
        apiUrl("/api/client-profile/me"),
        formData,
        { withCredentials: true }
      );

      toast.success("Profile updated successfully");
      setProfile((prev) => ({
        ...prev,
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

  /* ---------------- PAYMENT HANDLING ---------------- */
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

    const cardPattern = /^\d{16}$/;
    if (!cardPattern.test(cardNumber.replace(/\s/g, ""))) {
      newErrors.cardNumber = "Card number must be 16 digits";
    }

    const expiryPattern = /^(0[1-9]|1[0-2])\/\d{2}$/;
    if (!expiryPattern.test(expiryDate)) {
      newErrors.expiryDate = "Expiry date must be in MM/YY format";
    } else {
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

      if (!profile.client_id) {
        toast.error("Client ID not found. Please refresh and try again.");
        return;
      }

      const planPrices = { Basic: 199 * 30, Premium: 1999 * 12 }; // Monthly/Yearly conversion to cents
      const amount = planPrices[selectedPlan] || 0;

      const res = await axios.post(
        apiUrl("/api/subscriptions/process-payment"),
        {
          clientId: profile.client_id,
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

      setProfile((prev) => ({
        ...prev,
        subscription_plan: selectedPlan,
      }));
    } catch (err) {
      console.error("Payment Error:", err);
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
      <ClientHeader />
      <Toaster position="top-right" />

      <div className="pt-32 pb-12 px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {/* LEFT SECTION */}
          <div className="space-y-6">
            {/* PROFILE CARD */}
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
                  <div className="w-full h-full bg-gradient-to-br from-indigo-400 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                    <span className="text-4xl font-bold text-white">
                      {profile.name ? profile.name.charAt(0).toUpperCase() : 'C'}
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

              {/* CLIENT TYPE BADGE */}
              <div className="mt-3 inline-block px-3 py-1 rounded-full text-xs font-bold uppercase bg-indigo-100 text-indigo-700">
                {profile.client_type?.replace(/_/g, " ")}
              </div>

              {/* STATUS AND SUBSCRIPTION BADGES */}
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

                {subscriptionPlan === "Premium" ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-yellow-100 text-yellow-700">
                    💎 Premium
                  </span>
                ) : subscriptionPlan === "Basic" ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-blue-100 text-blue-700">
                    ✓ Basic
                  </span>
                ) : null}
              </div>
            </div>

            {/* SUBSCRIPTION PLANS */}
            <div className="bg-white p-6 rounded-3xl shadow-lg">
              <h3 className="font-bold mb-4">Subscribe to a Plan</h3>
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => openPaymentModal("Basic")}
                  className="px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition text-sm"
                >
                  Basic Plan - ₹199/month
                </button>
                <button
                  onClick={() => openPaymentModal("Premium")}
                  className="px-6 py-2 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 transition text-sm"
                >
                  Premium Plan - ₹1999/year
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SECTION */}
          <div className="md:col-span-2 space-y-6">
            {/* COMPANY DETAILS - Show only for company type */}
            {profile.client_type === "company" && companyDetails && (
              <div className="bg-white p-8 rounded-3xl shadow-lg">
                <h3 className="font-bold flex gap-2 mb-6">
                  <Building2 /> Company Details
                </h3>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500">Company Name</p>
                    <p className="font-semibold text-lg">{companyDetails.company_name}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Industry Type</p>
                      <p className="font-semibold">{companyDetails.industry_type || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Company Size</p>
                      <p className="font-semibold capitalize">{companyDetails.company_size || "N/A"}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 flex gap-1">
                      <MapPin size={14} /> Address
                    </p>
                    <p className="font-semibold">{companyDetails.company_address || "N/A"}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Description</p>
                    <p className="text-gray-700">{companyDetails.company_description || "No description provided"}</p>
                  </div>
                </div>
              </div>
            )}

            {/* COMPLETED PROJECTS */}
            <div className="bg-white p-8 rounded-3xl shadow-lg">
              <h3 className="font-bold flex gap-2 mb-6">
                <Briefcase /> Completed Projects
              </h3>

              {completedProjects.length > 0 ? (
                <div className="space-y-4">
                  {completedProjects.map((project) => (
                    <div key={project.project_id} className="border-l-4 border-green-500 pl-4 pb-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-lg">{project.title}</h4>
                          <p className="text-gray-600 text-sm mt-1">{project.description}</p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-green-100 text-green-700">
                          ✓ Completed
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-4 mt-3 text-sm">
                        <div>
                          <p className="text-gray-500">Budget</p>
                          <p className="font-semibold">₹{project.budget?.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-500 flex gap-1">
                            <Calendar size={14} /> Completed
                          </p>
                          <p className="font-semibold">
                            {project.end_date
                              ? new Date(project.end_date).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Assigned To</p>
                          <p className="font-semibold text-blue-600">{project.student_name || project.assignee_name || "N/A"}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No completed projects yet.</p>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* PAYMENT MODAL */}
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
                ₹{selectedPlan === "Basic" ? "199/month" : "1999/year"}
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
                  onChange={(e) =>
                    setCardNumber(e.target.value.replace(/\D/g, "").slice(0, 16))
                  }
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
                  onChange={(e) =>
                    setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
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
                {isProcessing ? "Processing..." : `Pay ₹${selectedPlan === "Basic" ? "199" : "1999"}`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
