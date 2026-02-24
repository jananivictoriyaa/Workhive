import React from "react";
import { motion } from "framer-motion";

export default function ClientHeader() {
  return (
    <>
      {/* ===== FIXED NAV HEADER ===== */}
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="fixed top-0 w-full bg-white/80 backdrop-blur-md shadow-md z-50"
      >
        <div className="max-w-7xl mx-auto flex justify-between items-center py-4 px-6">
          <h1 className="text-3xl font-bold text-blue-700 tracking-tight">
            WorkHive
          </h1>

          <nav className="space-x-8 text-gray-700 font-medium hidden md:block">
            <span className="hover:text-blue-600 cursor-pointer">Dashboard</span>
            <span className="hover:text-blue-600 cursor-pointer">Projects</span>
            <span className="hover:text-blue-600 cursor-pointer">Messages</span>
            <span className="hover:text-blue-600 cursor-pointer">Profile</span>
          </nav>
        </div>
      </motion.header>

      {/* ===== HERO SECTION ===== */}
      <motion.section
        className="pt-32 pb-24 bg-gradient-to-br from-blue-600 to-indigo-700 text-white text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <h2 className="text-5xl font-extrabold tracking-tight">
          Manage Projects. Hire Talent.
        </h2>

        <p className="mt-6 text-blue-100 max-w-2xl mx-auto text-lg">
          Post projects, review proposals, and collaborate with students easily.
        </p>
      </motion.section>
    </>
  );
}
