import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { DollarSign, Search, Download, Filter } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import AdminHeader from "./AdminHeader";
import Footer from "./Footer";

export default function ManagePayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMethod, setFilterMethod] = useState("all");

  useEffect(() => {
    fetchAllPayments();
  }, []);

  const fetchAllPayments = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        apiUrl("/api/payment/admin/all-payments"),
        { withCredentials: true }
      );
      console.log("✅ Fetched payments:", res.data);
      setPayments(res.data);
    } catch (error) {
      console.error("Failed to fetch payments:", error);
      toast.error("Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  // Filter payments based on search term and payment method
  const filteredPayments = payments.filter((payment) => {
    const matchesSearch =
      payment.proposal_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.project_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.client_id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter =
      filterMethod === "all" || payment.payment_method === filterMethod;

    return matchesSearch && matchesFilter;
  });

  // Calculate statistics
  const totalAmount = payments.reduce((sum, p) => sum + p.bid_amt, 0);
  const totalPayments = payments.length;

  const downloadCSV = () => {
    const headers = [
      "Payment ID",
      "Proposal ID",
      "Bid Amount",
      "Student Earnings",
      "Payment Method",
      "Project Title",
      "Student Name",
      "Student ID",
      "Client Name",
      "Client ID",
      "Payment Date",
    ];

    const rows = filteredPayments.map((p) => [
      p.payment_id,
      p.proposal_id,
      p.bid_amt,
      p.student_earnings,
      p.payment_method,
      p.project_title,
      p.student_name,
      p.student_id,
      p.client_name,
      p.client_id,
      new Date(p.payment_date).toLocaleDateString(),
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payments_report.csv";
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success("CSV downloaded successfully!");
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminHeader />
      <Toaster position="top-right" />

      <section className="py-16 px-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">💳 Manage Payments</h1>
          <p className="text-gray-600">
            View and track all student payments with proposal and client details
          </p>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-blue-500"
          >
            <p className="text-gray-600 text-sm font-medium">Total Payments</p>
            <p className="text-3xl font-bold text-gray-800 mt-2">{totalPayments}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-green-500"
          >
            <p className="text-gray-600 text-sm font-medium">Total Amount</p>
            <p className="text-3xl font-bold text-green-600 mt-2">₹{totalAmount.toLocaleString()}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-purple-500"
          >
            <p className="text-gray-600 text-sm font-medium">Showing</p>
            <p className="text-3xl font-bold text-purple-600 mt-2">{filteredPayments.length}</p>
          </motion.div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-2xl p-6 shadow-lg mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search by proposal ID, project, student, or client..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Filter by Payment Method */}
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">All Methods</option>
              <option value="card">Card</option>
              <option value="gpay">GPay</option>
              <option value="upi">UPI</option>
            </select>

            {/* Download Button */}
            <button
              onClick={downloadCSV}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
            >
              <Download size={18} />
              Export CSV
            </button>
          </div>
        </div>

        {/* Payments Table */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-2xl shadow-lg overflow-hidden"
        >
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <div className="text-center">
                <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4 animate-spin" />
                <p className="text-gray-500">Loading payments...</p>
              </div>
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="flex items-center justify-center p-12">
              <div className="text-center">
                <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No payments found</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                    <th className="px-6 py-4 text-left text-sm font-semibold">Payment ID</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Proposal ID</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Project</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Student</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Client ID</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Client Name</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold">Bid Amount</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Method</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredPayments.map((payment, index) => (
                    <motion.tr
                      key={payment.payment_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm font-semibold text-blue-600">
                        {payment.payment_id}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {payment.proposal_id}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                          {payment.project_title}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <div>
                          <p className="font-medium">{payment.student_name}</p>
                          <p className="text-xs text-gray-500">{payment.student_id}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-mono text-gray-700 bg-gray-50">
                        {payment.client_id}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 font-medium">
                        {payment.client_name}
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-right">
                        <span className="text-green-600">₹{payment.bid_amt.toLocaleString()}</span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            payment.payment_method === "gpay"
                              ? "bg-blue-100 text-blue-700"
                              : payment.payment_method === "card"
                              ? "bg-green-100 text-green-700"
                              : "bg-purple-100 text-purple-700"
                          }`}
                        >
                          {payment.payment_method === "gpay"
                            ? "GPay"
                            : payment.payment_method === "card"
                            ? "Card"
                            : "Other"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(payment.payment_date).toLocaleDateString()}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}
