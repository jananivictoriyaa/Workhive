import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

export default function AdminHeader() {
  return (
    <>
      {/* Header */}
      <motion.header 
        initial={{ y: -50, opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }} 
        transition={{ duration: 0.8 }}
        className="fixed top-0 w-full bg-white/80 backdrop-blur-md shadow-md z-50"
      >
        <div className="max-w-7xl mx-auto flex justify-between items-center py-4 px-6">
          <h1 className="text-3xl font-bold text-blue-700 tracking-tight">WorkHive</h1>
          <nav className="space-x-8 text-gray-700 font-medium hidden md:flex">
            <Link to="/AdminDashboard" className="hover:text-blue-600 transition-colors duration-300">Dashboard</Link>
            <Link to="/AdminSubscriptionPlans" className="hover:text-blue-600 transition-colors duration-300">Subscriptions</Link>
            <Link to="/ManageProjects" className="hover:text-blue-600 transition-colors duration-300">Projects</Link>
            <Link to="/ManageStudents" className="hover:text-blue-600 transition-colors duration-300">Students</Link>
            <Link to="/ManageClients" className="hover:text-blue-600 transition-colors duration-300">Clients</Link>
            <Link to="/ManagePayments" className="hover:text-blue-600 transition-colors duration-300">Payments</Link>
          </nav>
        </div>
      </motion.header>

      {/* HERO SECTION */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="pt-32 pb-24 bg-gradient-to-br from-blue-600 to-indigo-700 text-white text-center relative overflow-hidden"
      >
        <motion.h2
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-5xl font-extrabold tracking-tight drop-shadow-xl max-w-3xl mx-auto"
        >
           Admin Dashboard
        </motion.h2>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-6 text-blue-100 max-w-2xl mx-auto text-lg"
        >
        Manage users, projects, and monitor platform statistics at a glance.
        </motion.p>
      </motion.section>
    </>
  );
}
