import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast, Toaster } from "react-hot-toast";
import { motion } from "framer-motion";
import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";
import { Wallet, Smartphone } from "lucide-react";

export default function ClientPayment() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [payingId, setPayingId] = useState(null);
  const [paymentModal, setPaymentModal] = useState(false);
  const [paymentProject, setPaymentProject] = useState(null);
  const [gpayNumber, setGpayNumber] = useState("");
  const [errors, setErrors] = useState({});

  /* -------- Fetch completed projects -------- */
  const fetchCompletedProjects = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        apiUrl("/api/payment/completed-projects"),
        { withCredentials: true }
      );
      setProjects(res.data);
    } catch (error) {
      console.error("❌ Payment fetch error:", error);
      toast.error("Failed to load completed projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompletedProjects();
  }, []);

  /* -------- Open modal -------- */
  const openPaymentModal = (modalData) => {
    setPaymentProject(modalData);
    setPaymentModal(true);
    setGpayNumber("");
    setErrors({});
  };

  /* -------- Validate GPay number -------- */
  const validateGPay = () => {
    const newErrors = {};
    const phoneRegex = /^\d{10}$/;
    if (!gpayNumber.trim()) {
      newErrors.gpayNumber = "GPay number is required";
    } else if (!phoneRegex.test(gpayNumber)) {
      newErrors.gpayNumber = "Enter a valid 10-digit GPay number";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* -------- Handle payment submission -------- */
  const handlePayment = async () => {
    if (!validateGPay()) return;

    // ✅ FIX: always use member.student_id for team, student_id for individual
    const payingStudentId =
      paymentProject.member?.student_id || paymentProject.student_id;

    const uniqueKey = `${paymentProject.project_id}-${payingStudentId}`;
    setPayingId(uniqueKey);

    try {
      await axios.post(
        apiUrl("/api/payment/make-payment"),
        {
          project_id: paymentProject.project_id,
          student_id: payingStudentId,
          // ✅ FIX: send as number, not string
          total_team_members: Number(paymentProject.total_team_members),
          paymentMethod: "gpay",
          gpayNumber,
        },
        { withCredentials: true }
      );

      toast.success("Payment successful! ✅");
      setPaymentModal(false);
      await fetchCompletedProjects();
    } catch (error) {
      toast.error(error.response?.data?.message || "Payment failed ❌");
    } finally {
      setPayingId(null);
    }
  };

  /* ======================================================
     RENDER
  ====================================================== */
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 text-gray-800">
      <ClientHeader />
      <Toaster position="top-right" />

      <section className="py-16 px-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-2">💰 Pay Your Students</h2>
          <p className="text-gray-600 text-lg">
            Completed projects ready for payment
          </p>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin">
              <Wallet className="w-12 h-12 text-indigo-600" />
            </div>
            <p className="mt-4 text-gray-600 text-lg">Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          /* Empty state */
          <div className="text-center py-20 bg-white rounded-3xl shadow-lg">
            <Wallet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-xl">
              No completed projects available for payment
            </p>
          </div>
        ) : (
          /* Project cards grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.map((project) => {
              const isTeamProject = project.is_team === true;
              const teamMembersList = project.team_members || [];
              // ✅ FIX: use total_team_members from backend (includes already-paid members)
              const totalTeamMembers = project.total_team_members || 1;

              const paymentAmount =
                project.payment_details?.paymentAmount || project.bid_amt;
              const isLateWithReduction =
                project.payment_details?.deductionPercent > 0;

              /* ---- TEAM PROJECT: one card per unpaid member ---- */
              if (isTeamProject && teamMembersList.length >= 1) {
                return teamMembersList.map((member) => {
                  // ✅ FIX: split based on total_team_members, not unpaid count
                  const splitAmount = Math.round(
                    paymentAmount / totalTeamMembers
                  );

                  const uniqueKey = `${project.project_id}-${member.student_id}`;
                  const isProcessing = payingId === uniqueKey;

                  return (
                    <motion.div
                      key={uniqueKey}
                      whileHover={{ scale: 1.02, y: -5 }}
                      className="bg-white shadow-xl border border-gray-200 rounded-3xl overflow-hidden flex flex-col"
                    >
                      {/* Card Header */}
                      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white p-6">
                        <h3 className="text-xl font-bold">{project.title}</h3>
                      </div>

                      {/* Card Body */}
                      <div className="p-6 flex-1 flex flex-col">
                        {/* Team Name */}
                        {project.team_name && (
                          <div className="mb-3 p-3 bg-purple-50 border border-purple-200 rounded-xl">
                            <p className="text-xs font-semibold text-purple-700">
                              TEAM NAME
                            </p>
                            <p className="text-lg font-bold text-purple-900">
                              {project.team_name}
                            </p>
                          </div>
                        )}

                        {/* Member Info */}
                        <div className="mb-4 p-4 bg-blue-50 rounded-2xl border border-blue-200">
                          <p className="text-gray-600 text-xs font-medium">
                            {member.is_leader ? "👑 Team Leader" : "👤 Team Member"}
                          </p>
                          <div className="flex items-center gap-3 mt-2">
                            <div
                              className={`w-8 h-8 rounded-full text-white flex items-center justify-center text-sm font-bold ${
                                member.is_leader
                                  ? "bg-yellow-600"
                                  : "bg-indigo-600"
                              }`}
                            >
                              {member.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-lg font-semibold text-gray-800">
                              {member.name}
                            </span>
                          </div>
                        </div>

                        {/* Payment breakdown */}
                        <div className="mb-4 p-3 bg-gray-50 rounded-2xl text-sm space-y-2">
                          <div className="flex justify-between">
                            <span className="font-semibold text-gray-700">
                              Original Bid:
                            </span>
                            {isLateWithReduction ? (
                              <span className="line-through text-gray-400">
                                ₹{project.bid_amt}
                              </span>
                            ) : (
                              <span className="text-gray-700">
                                ₹{project.bid_amt}
                              </span>
                            )}
                          </div>
                          {isLateWithReduction && (
                            <div className="flex justify-between">
                              <span className="font-semibold text-orange-700">
                                After 25% Reduction:
                              </span>
                              <span className="text-orange-700 font-bold">
                                ₹{paymentAmount}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="font-semibold text-gray-700">
                              Team Members:
                            </span>
                            <span className="text-gray-700">
                              {totalTeamMembers}
                            </span>
                          </div>
                          <div className="border-t border-gray-300 pt-2 flex justify-between">
                            <span className="font-semibold text-gray-700">
                              Individual Share:
                            </span>
                            <span className="text-green-600 font-bold">
                              ₹{splitAmount}
                            </span>
                          </div>
                        </div>

                        {/* Amount to Pay */}
                        <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300 rounded-2xl p-4 mb-6 text-center">
                          <p className="text-gray-600 text-sm font-medium">
                            Amount to Pay
                          </p>
                          <p className="text-3xl font-bold text-green-700 mt-1">
                            ₹{splitAmount}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            for {member.name}
                          </p>
                        </div>

                        {/* Pay Button */}
                        <button
                          onClick={() =>
                            openPaymentModal({
                              ...project,
                              member,
                              splitAmount,
                            })
                          }
                          disabled={isProcessing}
                          className={`w-full py-3 px-4 rounded-2xl font-semibold text-white transition-all flex items-center justify-center gap-2 ${
                            isProcessing
                              ? "bg-gray-400 cursor-not-allowed"
                              : "bg-gradient-to-r from-indigo-600 to-indigo-700 hover:shadow-lg"
                          }`}
                        >
                          <Smartphone className="w-5 h-5" />
                          {isProcessing ? "Processing..." : "Pay via GPay"}
                        </button>
                      </div>
                    </motion.div>
                  );
                });
              }

              /* ---- INDIVIDUAL PROJECT: single card ---- */
              return (
                <motion.div
                  key={project.proposal_id}
                  whileHover={{ scale: 1.02, y: -5 }}
                  className={`bg-white shadow-xl border-2 rounded-3xl overflow-hidden flex flex-col h-fit ${
                    isLateWithReduction
                      ? "border-orange-400"
                      : "border-gray-200"
                  }`}
                >
                  {/* Card Header */}
                  <div
                    className={`bg-gradient-to-r text-white p-4 ${
                      isLateWithReduction
                        ? "from-orange-600 to-orange-700"
                        : "from-indigo-600 to-indigo-700"
                    }`}
                  >
                    <h3 className="text-lg font-bold line-clamp-1">
                      {project.title}
                    </h3>
                    {isLateWithReduction && (
                      <p className="text-xs text-orange-100 mt-1">
                        ⚠️ Project Late - 25% Reduction Applied
                      </p>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col">
                    {/* Student Info */}
                    <div className="mb-3 p-2 bg-blue-50 rounded-xl border border-blue-200">
                      <p className="text-xs font-semibold text-gray-600">
                        Student
                      </p>
                      <p className="text-sm font-bold text-gray-800">
                        {project.student_name || "N/A"}
                      </p>
                    </div>

                    {/* Bid Info */}
                    <div
                      className={`mb-3 p-2 rounded-xl text-xs space-y-1 ${
                        isLateWithReduction
                          ? "bg-orange-50 border border-orange-200"
                          : "bg-gray-50 border border-gray-200"
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="font-semibold text-gray-700">
                          Original Bid:
                        </span>
                        {isLateWithReduction ? (
                          <span className="text-gray-400 line-through">
                            ₹{project.bid_amt}
                          </span>
                        ) : (
                          <span className="text-green-600 font-bold">
                            ₹{project.bid_amt}
                          </span>
                        )}
                      </div>
                      {isLateWithReduction && (
                        <div className="flex justify-between border-t border-orange-200 pt-1 mt-1">
                          <span className="font-semibold text-orange-700">
                            After 25% Reduction:
                          </span>
                          <span className="text-orange-700 font-bold">
                            ₹{paymentAmount}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Amount to Pay */}
                    <div
                      className={`rounded-2xl p-3 mb-4 text-center border-2 ${
                        isLateWithReduction
                          ? "bg-orange-50 border-orange-400"
                          : "bg-gradient-to-br from-green-50 to-green-100 border-green-300"
                      }`}
                    >
                      <p
                        className={`text-xs font-medium ${
                          isLateWithReduction
                            ? "text-orange-600"
                            : "text-gray-600"
                        }`}
                      >
                        Amount to Pay
                      </p>
                      <p
                        className={`text-2xl font-bold mt-1 ${
                          isLateWithReduction
                            ? "text-orange-700"
                            : "text-green-700"
                        }`}
                      >
                        ₹{paymentAmount}
                      </p>
                      {isLateWithReduction && (
                        <p className="text-xs text-orange-600 mt-1">
                          Reduced due to late delivery
                        </p>
                      )}
                    </div>

                    {/* Pay Button */}
                    <button
                      onClick={() => openPaymentModal(project)}
                      disabled={payingId === project.proposal_id}
                      className={`w-full py-2 px-4 rounded-2xl font-semibold text-white text-sm transition-all flex items-center justify-center gap-2 ${
                        payingId === project.proposal_id
                          ? "bg-gray-400 cursor-not-allowed"
                          : "bg-gradient-to-r from-indigo-600 to-indigo-700 hover:shadow-lg"
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                      {payingId === project.proposal_id
                        ? "Processing..."
                        : "Pay via GPay"}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* ===================== PAYMENT MODAL ===================== */}
      {paymentModal && paymentProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <h2 className="text-lg font-bold text-indigo-700 mb-3">
              💳 Payment for {paymentProject.title}
            </h2>

            {/* Team Name (team projects only) */}
            {paymentProject.is_team && paymentProject.team_name && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-3">
                <p className="text-xs font-semibold text-purple-700">
                  TEAM NAME
                </p>
                <p className="text-lg font-bold text-purple-900">
                  {paymentProject.team_name}
                </p>
              </div>
            )}

            {/* Member Info (team projects only) */}
            {paymentProject.member && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                <h3 className="font-semibold text-blue-900 mb-2 text-sm">
                  {paymentProject.member.is_leader
                    ? "👑 Team Leader"
                    : "👤 Team Member"}
                </h3>
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-full text-white flex items-center justify-center text-xs font-bold ${
                      paymentProject.member.is_leader
                        ? "bg-yellow-600"
                        : "bg-indigo-600"
                    }`}
                  >
                    {paymentProject.member.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-gray-700 text-sm font-semibold">
                    {paymentProject.member.name}
                  </span>
                </div>
              </div>
            )}

            {/* Payment Breakdown */}
            {paymentProject.splitAmount ? (
              // TEAM: show split breakdown
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-3 text-xs text-purple-900 space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold">Original Bid:</span>
                  <span>₹{paymentProject.bid_amt}</span>
                </div>
                {paymentProject.payment_details?.deductionPercent > 0 && (
                  <div className="flex justify-between">
                    <span className="font-semibold text-orange-700">
                      After 25% Reduction:
                    </span>
                    <span className="text-orange-700 font-bold">
                      ₹{paymentProject.payment_details.paymentAmount}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="font-semibold">Total Members:</span>
                  <span>{paymentProject.total_team_members}</span>
                </div>
                <div className="flex justify-between border-t border-purple-300 pt-1 mt-1">
                  <span className="font-semibold">Individual Share:</span>
                  <span className="text-green-600 font-bold">
                    ₹{paymentProject.splitAmount}
                  </span>
                </div>
              </div>
            ) : (
              // INDIVIDUAL: show full amount
              <div
                className={`rounded-lg p-3 mb-3 border text-xs space-y-2 ${
                  paymentProject.payment_details?.deductionPercent > 0
                    ? "bg-orange-50 border-orange-200"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-700">
                    Original Bid:
                  </span>
                  <span
                    className={
                      paymentProject.payment_details?.deductionPercent > 0
                        ? "line-through text-gray-400"
                        : "text-gray-700"
                    }
                  >
                    ₹{paymentProject.bid_amt}
                  </span>
                </div>
                {paymentProject.payment_details?.deductionPercent > 0 && (
                  <div className="flex justify-between border-t border-orange-200 pt-2">
                    <span className="font-semibold text-orange-700">
                      After 25% Late Fee:
                    </span>
                    <span className="text-orange-700 font-bold">
                      ₹{paymentProject.payment_details.paymentAmount}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Final Amount Display */}
            {(() => {
              const finalAmount = paymentProject.splitAmount
                ? paymentProject.splitAmount
                : paymentProject.payment_details?.paymentAmount ||
                  paymentProject.bid_amt;
              const isReduced =
                paymentProject.payment_details?.deductionPercent > 0;

              return (
                <div
                  className={`rounded-lg p-3 mb-3 text-center border-2 ${
                    isReduced
                      ? "bg-orange-50 border-orange-400"
                      : "bg-green-50 border-green-300"
                  }`}
                >
                  <p
                    className={`text-xs ${
                      isReduced ? "text-orange-600" : "text-gray-600"
                    }`}
                  >
                    Amount to Pay
                  </p>
                  <p
                    className={`text-2xl font-bold mt-1 ${
                      isReduced ? "text-orange-700" : "text-green-700"
                    }`}
                  >
                    ₹{finalAmount}
                  </p>
                  {isReduced && (
                    <p className="text-xs text-orange-600 mt-1">
                      💯 25% Late Fee Applied
                    </p>
                  )}
                </div>
              );
            })()}

            {/* GPay Input */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
              <div className="flex items-center gap-2 mb-2">
                <Smartphone className="w-4 h-4 text-blue-600" />
                <span className="font-semibold text-blue-900 text-sm">
                  Google Pay (GPay)
                </span>
              </div>
              <p className="text-xs text-gray-700 mb-2">
                Enter the 10-digit mobile number linked to your GPay account.
              </p>
              <input
                type="tel"
                placeholder="Enter 10-digit GPay number"
                value={gpayNumber}
                onChange={(e) =>
                  setGpayNumber(e.target.value.replace(/\D/g, ""))
                }
                maxLength={10}
                className={`w-full border-2 rounded-lg p-2 text-center text-sm font-semibold tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.gpayNumber ? "border-red-500" : "border-blue-300"
                }`}
              />
              {errors.gpayNumber && (
                <p className="text-red-500 text-xs mt-1 font-medium">
                  {errors.gpayNumber}
                </p>
              )}
            </div>

            {/* Note */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 mb-3 text-xs text-yellow-800">
              ⚠️ <span className="font-semibold">Note:</span> Only GPay
              payments are supported.
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => setPaymentModal(false)}
                disabled={!!payingId}
                className="flex-1 px-3 py-2 rounded-lg bg-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-300 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handlePayment}
                disabled={!!payingId}
                className={`flex-1 px-3 py-2 rounded-lg text-white font-semibold text-sm transition-all ${
                  payingId
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-indigo-600 to-indigo-700 hover:shadow-lg"
                }`}
              >
                {payingId
                  ? "Processing..."
                  : `Pay ₹${
                      paymentProject.splitAmount ||
                      paymentProject.payment_details?.paymentAmount ||
                      paymentProject.bid_amt
                    }`}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <Footer />
    </div>
  );
}