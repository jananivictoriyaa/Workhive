import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { CreditCard, Search, Filter, Calendar, CheckCircle, AlertCircle } from "lucide-react";

export default function AdminSubscriptionPlans() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPlan, setFilterPlan] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [userType, setUserType] = useState("students"); // "students" or "clients"

  useEffect(() => {
    setFilterPlan("all"); // Reset plan filter when switching user type
    fetchSubscriptions();
  }, [userType]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const endpoint = userType === "students" 
        ? apiUrl("/api/admin/subscriptions")
        : apiUrl("/api/admin/client-subscriptions");
      
      const res = await axios.get(endpoint, { withCredentials: true });
      setSubscriptions(res.data);
    } catch (err) {
      console.error("Error fetching subscriptions:", err);
      toast.error("Failed to fetch subscriptions");
    } finally {
      setLoading(false);
    }
  };

  // Filter subscriptions
  const filteredSubscriptions = subscriptions.filter((sub) => {
    const name = userType === "students" ? sub.student_name : sub.client_name;
    const email = userType === "students" ? sub.student_email : sub.client_email;
    const id = userType === "students" ? sub.student_id : sub.client_id;

    const matchesSearch =
      name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      id?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPlan = filterPlan === "all" || sub.subscription_plan === filterPlan;
    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "active" && sub.isActive && new Date(sub.expiryDate) > new Date()) ||
      (filterStatus === "expired" && (!sub.isActive || new Date(sub.expiryDate) <= new Date())) ||
      (filterStatus === "inactive" && !sub.isActive);

    return matchesSearch && matchesPlan && matchesStatus;
  });

  const isExpired = (expiryDate) => new Date(expiryDate) <= new Date();
  const daysRemaining = (expiryDate) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    return daysLeft > 0 ? daysLeft : 0;
  };

  const getPlanColor = (plan) => {
    switch (plan) {
      case "Basic":
        return "bg-blue-100 text-blue-700 border-blue-300";
      case "Pro":
        return "bg-purple-100 text-purple-700 border-purple-300";
      case "Premium":
        return "bg-yellow-100 text-yellow-700 border-yellow-300";
      default:
        return "bg-gray-100 text-gray-700 border-gray-300";
    }
  };

  const getStatusColor = (isActive, expiryDate) => {
    if (!isActive || isExpired(expiryDate)) {
      return "bg-red-100 text-red-700";
    }
    return "bg-green-100 text-green-700";
  };

  const getStatusText = (isActive, expiryDate) => {
    if (!isActive) return "Inactive";
    if (isExpired(expiryDate)) return "Expired";
    return "Active";
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <Toaster position="top-right" />

      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 flex items-center gap-3 mb-2">
              <CreditCard className="text-blue-600" size={32} /> Subscription Plans Management
            </h1>
            <p className="text-gray-600">Monitor all {userType} subscription details and plans</p>
          </div>
          
          {/* Toggle Button */}
          <div className="flex gap-2 bg-gray-200 rounded-full p-1">
            <button
              onClick={() => setUserType("students")}
              className={`px-6 py-2 rounded-full font-semibold transition ${
                userType === "students"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-transparent text-gray-700 hover:text-gray-900"
              }`}
            >
              Students
            </button>
            <button
              onClick={() => setUserType("clients")}
              className={`px-6 py-2 rounded-full font-semibold transition ${
                userType === "clients"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-transparent text-gray-700 hover:text-gray-900"
              }`}
            >
              Clients
            </button>
          </div>
        </div>

        {/* Filters & Search */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-6 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search Box */}
            <div className="relative col-span-1 md:col-span-2">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder={`Search by name, email, or ${userType === "students" ? "student" : "client"} ID...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Filter by Plan */}
            <select
              value={filterPlan}
              onChange={(e) => setFilterPlan(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Plans</option>
              {userType === "students" ? (
                <>
                  <option value="Basic">Basic (₹1000)</option>
                  <option value="Pro">Pro (₹2000)</option>
                  <option value="Premium">Premium (₹3000)</option>
                </>
              ) : (
                <>
                  <option value="Basic">Basic (₹199)</option>
                  <option value="Premium">Premium (₹1999)</option>
                </>
              )}
            </select>

            {/* Filter by Status */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
            <div className="text-center">
              <p className="text-gray-600 text-sm">Total Subscriptions</p>
              <p className="text-2xl font-bold text-blue-600">{subscriptions.length}</p>
            </div>
            <div className="text-center">
              <p className="text-gray-600 text-sm">Active Plans</p>
              <p className="text-2xl font-bold text-green-600">
                {subscriptions.filter((s) => s.isActive && !isExpired(s.expiryDate)).length}
              </p>
            </div>
            <div className="text-center">
              <p className="text-gray-600 text-sm">Expired</p>
              <p className="text-2xl font-bold text-red-600">
                {subscriptions.filter((s) => isExpired(s.expiryDate)).length}
              </p>
            </div>
            <div className="text-center">
              <p className="text-gray-600 text-sm">Total Revenue</p>
              <p className="text-2xl font-bold text-purple-600">
                ₹{subscriptions.reduce((sum, s) => sum + (s.price || 0), 0)}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Subscriptions Table */}
        {loading ? (
          <div className="text-center py-20">
            <div className="spinner-border animate-spin inline-block w-12 h-12 border-4 rounded-full border-blue-600 border-t-transparent"></div>
            <p className="mt-4 text-gray-600 text-lg">Loading subscriptions...</p>
          </div>
        ) : filteredSubscriptions.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <AlertCircle className="mx-auto mb-4 text-yellow-500" size={48} />
            <p className="text-gray-600 text-lg">No subscriptions found</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gradient-to-r from-gray-100 to-gray-50 text-gray-700 uppercase text-sm font-semibold sticky top-0">
                  <tr>
                    <th className="p-4">{userType === "students" ? "Student" : "Client"} Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">{userType === "students" ? "Student" : "Client"} ID</th>
                    <th className="p-4">Plan</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Start Date</th>
                    <th className="p-4">Expiry Date</th>
                    <th className="p-4">Days Remaining</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredSubscriptions.map((sub, index) => {
                    const expired = isExpired(sub.expiryDate);
                    const daysLeft = daysRemaining(sub.expiryDate);

                    return (
                      <motion.tr
                        key={sub.subscription_id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className={`hover:bg-gray-50 transition ${
                          expired ? "bg-red-50" : sub.isActive ? "bg-green-50" : "bg-gray-50"
                        }`}
                      >
                        <td className="p-4 font-semibold text-gray-800">
                          {userType === "students" ? sub.student_name : sub.client_name || "N/A"}
                        </td>
                        <td className="p-4 text-gray-600 text-sm">
                          {userType === "students" ? sub.student_email : sub.client_email || "N/A"}
                        </td>
                        <td className="p-4 text-gray-600 text-sm font-mono">
                          {userType === "students" ? sub.student_id : sub.client_id || "N/A"}
                        </td>
                        <td className="p-4">
                          <span className={`px-4 py-2 rounded-full text-xs font-bold border ${getPlanColor(sub.subscription_plan)}`}>
                            {sub.subscription_plan}
                          </span>
                        </td>
                        <td className="p-4 font-semibold text-green-600">₹{sub.price}</td>
                        <td className="p-4 text-gray-600 text-sm">
                          {new Date(sub.startDate).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="p-4 text-gray-600 text-sm">
                          {new Date(sub.expiryDate).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="p-4">
                          {expired ? (
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                              Expired
                            </span>
                          ) : (
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${daysLeft > 30 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                              {daysLeft} days
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {expired || !sub.isActive ? (
                              <AlertCircle size={18} className="text-red-600" />
                            ) : (
                              <CheckCircle size={18} className="text-green-600" />
                            )}
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(sub.isActive, sub.expiryDate)}`}>
                              {getStatusText(sub.isActive, sub.expiryDate)}
                            </span>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Plan Details Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-lg p-8 mt-8"
        >
          <h2 className="text-2xl font-bold mb-6 text-gray-800">{userType === "students" ? "Student" : "Client"} Subscription Plan Details</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {userType === "students" ? (
              <>
                {/* STUDENT PLANS */}
                {/* Basic Plan */}
                <div className="border-2 border-blue-300 rounded-xl p-6 bg-blue-50">
                  <h3 className="text-xl font-bold text-blue-700 mb-2">Basic Plan</h3>
                  <p className="text-3xl font-bold text-blue-600 mb-4">₹1,000/year</p>
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-1">✓</span>
                      <span>Apply to unlimited projects after 3 free projects</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-1">✓</span>
                      <span>Unlimited bids on projects</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-1">✓</span>
                      <span>Free messaging with clients</span>
                    </li>
                  </ul>
                </div>

                {/* Pro Plan */}
                <div className="border-2 border-purple-300 rounded-xl p-6 bg-purple-50">
                  <h3 className="text-xl font-bold text-purple-700 mb-2">Pro Plan</h3>
                  <p className="text-3xl font-bold text-purple-600 mb-4">₹2,000/year</p>
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold mt-1">✓</span>
                      <span>Top proposal placement on projects</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold mt-1">✓</span>
                      <span>Skill-match recommendations</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold mt-1">✓</span>
                      <span>Unlimited bids and free chat</span>
                    </li>
                  </ul>
                </div>

                {/* Premium Plan */}
                <div className="border-2 border-yellow-300 rounded-xl p-6 bg-yellow-50">
                  <h3 className="text-xl font-bold text-yellow-700 mb-2">Premium Plan</h3>
                  <p className="text-3xl font-bold text-yellow-600 mb-4">₹3,000/year</p>
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-yellow-600 font-bold mt-1">✓</span>
                      <span>Bid on high-budget projects (₹7,000+)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-yellow-600 font-bold mt-1">✓</span>
                      <span>Top placement + Skill recommendations</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-yellow-600 font-bold mt-1">✓</span>
                      <span>Unlimited everything</span>
                    </li>
                  </ul>
                </div>
              </>
            ) : (
              <>
                {/* CLIENT PLANS */}
                {/* Basic Plan */}
                <div className="border-2 border-blue-300 rounded-xl p-6 bg-blue-50">
                  <h3 className="text-xl font-bold text-blue-700 mb-2">Basic Plan</h3>
                  <p className="text-3xl font-bold text-blue-600 mb-4">₹199/Monthly</p>
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-1">✓</span>
                      <span>Basic project management</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-1">✓</span>
                      <span>Free messaging with students</span>
                    </li>
                  </ul>
                </div>

                {/* Premium Plan */}
                <div className="border-2 border-yellow-300 rounded-xl p-6 bg-yellow-50">
                  <h3 className="text-xl font-bold text-yellow-700 mb-2">Premium Plan</h3>
                  <p className="text-3xl font-bold text-yellow-600 mb-4">₹1,999/yearly</p>
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-yellow-600 font-bold mt-1">✓</span>
                      <span>Unlimited projects + advanced features</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-yellow-600 font-bold mt-1">✓</span>
                      <span>View student Ratings</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-yellow-600 font-bold mt-1">✓</span>
                      <span>View student progress tracking</span>
                    </li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
