import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Briefcase,
  Star,
  Layers,
  ClipboardList,
  Wallet,
  MessageSquare,
} from "lucide-react";

import StudentHeader from "./StudentHeader";

export default function StudentHome() {
  const navigate = useNavigate();

  /* 🔹 State for logged-in student */
  const [studentName, setStudentName] = useState("");

  /* ================= FETCH CURRENT STUDENT ================= */
  useEffect(() => {
    const fetchStudent = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/api/student/me",
          { withCredentials: true }
        );
        setStudentName(res.data.name);
      } catch (err) {
        toast.error("Session expired. Please login again.");
        navigate("/StudentLogin");
      }
    };
    fetchStudent();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">

      {/* ---------------- HEADER ---------------- */}
      <StudentHeader />

      {/* ---------------- WELCOME SECTION ---------------- */}
      <motion.section
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="py-14 px-6 max-w-7xl mx-auto"
      >
        <div className="bg-white shadow-xl rounded-3xl p-8 border border-gray-200">
          <h2 className="text-3xl font-bold text-gray-800">
            Welcome back,{" "}
            <span className="text-blue-600">
              {studentName || "Student"}
            </span>{" "}
            👋
          </h2>
          <p className="text-gray-500 mt-2 text-lg">
            Here’s your freelance summary today.
          </p>

          {/* ---------------- QUICK STATS ---------------- */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-blue-50 border border-blue-200 rounded-2xl p-6 shadow"
            >
              <Briefcase className="w-10 h-10 text-blue-600" />
              <h3 className="mt-3 text-xl font-semibold">
                12 Active Projects
              </h3>
              <p className="text-gray-600 text-sm">
                Projects you're working on
              </p>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-green-50 border border-green-200 rounded-2xl p-6 shadow"
            >
              <Star className="w-10 h-10 text-green-600" />
              <h3 className="mt-3 text-xl font-semibold">4.8 Rating</h3>
              <p className="text-gray-600 text-sm">
                Client satisfaction
              </p>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 shadow"
            >
              <Wallet className="w-10 h-10 text-indigo-600" />
              <h3 className="mt-3 text-xl font-semibold">
                ₹12,500 Earned
              </h3>
              <p className="text-gray-600 text-sm">
                Earnings this month
              </p>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* ---------------- FEATURES ---------------- */}
      <section className="py-20 px-6 max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
        {[
          {
            icon: <Briefcase className="w-14 h-14 text-blue-600" />,
            title: "Find Freelance Projects",
            desc: "Work on tasks that match your skills.",
            link: "/StudentProjects",
          },
          {
            icon: <ClipboardList className="w-14 h-14 text-indigo-600" />,
            title: "My Projects",
            desc: "Track assigned projects and tasks.",
            link: "/StudentMyProjects",
          },
          {
            icon: <Star className="w-14 h-14 text-yellow-500" />,
            title: "Build Profile",
            desc: "Improve ratings and visibility.",
            link: "/StudentProfile",
          },
          {
            icon: <Layers className="w-14 h-14 text-purple-600" />,
            title: "Project Progress",
            desc: "Monitor deadlines and milestones.",
            link: "/StudentProjectTasks",
          },
          {
            icon: <MessageSquare className="w-14 h-14 text-blue-600" />,
            title: "Inbox",
            desc: "Chat with clients instantly.",
            link: "/Inbox",
          },
          {
            icon: <Wallet className="w-14 h-14 text-green-600" />,
            title: "Payments",
            desc: "Secure and guaranteed payments.",
          },
        ].map((feature, idx) => (
          <motion.div
            key={idx}
            whileHover={{ scale: 1.05, y: -5 }}
            onClick={() => feature.link && navigate(feature.link)}
            className="bg-white shadow-xl rounded-3xl p-6 border cursor-pointer"
          >
            {feature.icon}
            <h3 className="mt-4 text-2xl font-semibold">
              {feature.title}
            </h3>
            <p className="text-gray-600 mt-3">
              {feature.desc}
            </p>
          </motion.div>
        ))}
      </section>

      {/* ---------------- FOOTER ---------------- */}
      <footer className="text-center py-10 bg-gray-900 text-gray-300">
        © 2025 WorkHive — All Rights Reserved
      </footer>
    </div>
  );
}
