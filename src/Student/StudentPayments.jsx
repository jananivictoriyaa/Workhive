import { apiUrl } from "../config/api.js";
// src/Student/StudentPayments.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast, Toaster } from "react-hot-toast";
import { motion } from "framer-motion";
import StudentHeader from "./StudentHeader";
import Footer from "../Admin/Footer";
import { Wallet, CheckCircle, Smartphone, Calendar, User } from "lucide-react";

export default function StudentPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch payments received
  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        apiUrl("/api/payment/student"),
        { withCredentials: true }
      );
      setPayments(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load received payments ❌");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 text-gray-800">
      <StudentHeader />
      <Toaster position="top-right" />

      <section className="py-16 px-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-2">💰 Payments Received</h2>
          <p className="text-gray-600 text-lg">Track all your project earnings</p>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin">
              <Wallet className="w-12 h-12 text-indigo-600" />
            </div>
            <p className="mt-4 text-gray-600 text-lg">Loading payments...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-lg">
            <Wallet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-xl">No payments received yet</p>
            <p className="text-gray-400 text-sm mt-2">Complete projects and get paid 🚀</p>
          </div>
        ) : (
          <div>
            {/* Summary Card */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-3xl p-8 mb-12 shadow-xl"
            >
              <p className="text-green-100 text-sm font-semibold mb-2">Total Earned</p>
              <h3 className="text-5xl font-bold mb-6">
                ₹{payments.reduce((sum, p) => sum + (p.amount_earned || 0), 0).toLocaleString()}
              </h3>
              <div className="flex gap-8 text-sm">
                <div>
                  <p className="text-green-100">Total Projects</p>
                  <p className="text-2xl font-bold">{payments.length}</p>
                </div>
                <div>
                  <p className="text-green-100">Average Payment</p>
                  <p className="text-2xl font-bold">₹{Math.round(payments.reduce((sum, p) => sum + (p.amount_earned || 0), 0) / payments.length)}</p>
                </div>
              </div>
            </motion.div>

            {/* Payments Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {payments.map((payment, idx) => (
                <motion.div
                  key={payment.payment_id}
                  whileHover={{ scale: 1.02, y: -5 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-white shadow-xl border border-gray-200 rounded-3xl overflow-hidden flex flex-col"
                >
                  {/* Card Header */}
                  <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white p-6">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-semibold">Payment Received</span>
                      </div>
                      {payment.is_team && (
                        <span className="bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-xs font-bold">👥 Team</span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold">{payment.project_title}</h3>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col">
                    {/* Amount */}
                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300 rounded-2xl p-4 mb-6 text-center">
                      <p className="text-gray-600 text-sm font-medium">Amount Received</p>
                      <p className="text-3xl font-bold text-green-700 mt-1">₹{payment.amount_earned}</p>
                      {payment.is_team && payment.team_info && (
                        <p className="text-xs text-gray-500 mt-2">Share of {payment.team_info.team_size} members</p>
                      )}
                    </div>

                    {/* Payment Details */}
                    <div className="space-y-4 mb-6">
                      <div className="flex items-start gap-3">
                        <User className="w-5 h-5 text-indigo-600 mt-1 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-500 font-semibold">CLIENT</p>
                          <p className="font-semibold text-gray-800">{payment.client_name}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Smartphone className="w-5 h-5 text-indigo-600 mt-1 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-500 font-semibold">PAYMENT METHOD</p>
                          <p className="font-semibold text-gray-800">
                            {(payment.payment_method || payment.method || "GPay")
                              .toString()
                              .toUpperCase()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Calendar className="w-5 h-5 text-indigo-600 mt-1 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-500 font-semibold">DATE</p>
                          <p className="font-semibold text-gray-800">
                            {new Date(payment.date || payment.createdAt).toLocaleDateString("en-IN", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Team Info (if team project) */}
                    {payment.is_team && payment.team_info && (
                      <div className="mb-4 p-3 bg-purple-50 rounded-xl border border-purple-200">
                        <p className="text-xs font-bold text-purple-700 mb-2">👥 TEAM PROJECT</p>
                        <p className="text-sm font-semibold text-gray-800 mb-1">{payment.team_info.team_name}</p>
                        <p className="text-xs text-gray-600">{payment.team_info.team_size} team members total</p>
                      </div>
                    )}

                    {/* Status Badge */}
                    <div className="bg-green-100 rounded-xl p-3 text-center border border-green-300">
                      <p className="text-green-700 font-bold text-sm flex items-center justify-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Payment Completed
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}