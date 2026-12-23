import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  X,
} from "lucide-react";

import StudentHeader from "./StudentHeader";

export default function StudentHome() {
  const navigate = useNavigate();

  /* 🔹 State for logged-in student */
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [activeProjectsCount, setActiveProjectsCount] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [isTopThree, setIsTopThree] = useState(false);
  const [topThreeRank, setTopThreeRank] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false);

  /* ================= FETCH CURRENT STUDENT ================= */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentRes = await axios.get(
          apiUrl("/api/student/me"),
          { withCredentials: true }
        );
        setStudentName(studentRes.data.name);
        setStudentId(studentRes.data.student_id);

        const projectsRes = await axios.get(
          apiUrl("/api/project/student/my-projects"),
          { withCredentials: true }
        );

        const activeCount = projectsRes.data.filter((p) => {
          if (Array.isArray(p.tasks) && p.tasks.length > 0) {
            return p.tasks.some((t) => t.status !== "completed");
          }
          return p.status === "assigned" || p.status === "in_progress";
        }).length;
        setActiveProjectsCount(activeCount);
      } catch (err) {
        toast.error("Session expired. Please login again.");
        navigate("/Login");
      }
    };
    fetchData();
  }, [navigate]);

  /* ================= FETCH RATING AND EARNINGS ================= */
  useEffect(() => {
    if (!studentId) return;

    const fetchStats = async () => {
      try {
        // Fetch average rating
        const ratingRes = await axios.get(
          apiUrl(`/api/ratings/student/${studentId}/average`),
          { withCredentials: true }
        );
        const currentRating = ratingRes.data.average || 0;
        setAverageRating(currentRating);

        // Fetch total earnings from payments
        const paymentsRes = await axios.get(
          apiUrl("/api/payment/student"),
          { withCredentials: true }
        );
        const total = paymentsRes.data.reduce(
          (sum, p) => sum + (p.amount_earned || 0),
          0
        );
        setTotalEarned(total);

        // Check if student is in top 3 by rating
        checkIfTopThree(currentRating);
      } catch (err) {
        console.error("Failed to fetch stats:", err);
      }
    };
    fetchStats();
  }, [studentId]);

  /* ================= CHECK IF IN TOP 3 ================= */
  const checkIfTopThree = async (currentRating) => {
    try {
      const studentsRes = await axios.get(
        apiUrl("/api/student"),
        { withCredentials: true }
      );

      // Get all students with their average ratings
      const studentsWithRatings = await Promise.all(
        studentsRes.data.map(async (student) => {
          try {
            const ratingRes = await axios.get(
              apiUrl(`/api/ratings/student/${student.student_id}/average`),
              { withCredentials: true }
            );
            return {
              ...student,
              avgRating: ratingRes.data.average || 0,
            };
          } catch {
            return {
              ...student,
              avgRating: 0,
            };
          }
        })
      );

      // Sort by rating and get top 3
      const topThreeStudents = studentsWithRatings
        .sort((a, b) => b.avgRating - a.avgRating)
        .slice(0, 3);

      // Check if current student is in top 3
      const rankInTopThree = topThreeStudents.findIndex(
        (s) => s.student_id === studentId
      );

      // Only show celebration if in top 3 AND has a rating greater than 0
      if (rankInTopThree !== -1 && currentRating > 0) {
        setIsTopThree(true);
        setTopThreeRank(rankInTopThree + 1);
        
        // Check if celebration has already been shown in this session
        const celebrationShown = sessionStorage.getItem(`celebration_shown_${studentId}`);
        if (!celebrationShown) {
          setShowCelebration(true);
          // Mark celebration as shown for this session
          sessionStorage.setItem(`celebration_shown_${studentId}`, "true");
        }
      }
    } catch (err) {
      console.error("Failed to check top 3:", err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* =============== CONFETTI COMPONENT =============== */}
      <AnimatePresence>
        {showCelebration && (
          <div className="fixed inset-0 pointer-events-none overflow-hidden">
            {[...Array(50)].map((_, i) => (
              <motion.div
                key={i}
                initial={{
                  x: Math.random() * window.innerWidth,
                  y: -20,
                  opacity: 1,
                  rotate: 0,
                }}
                animate={{
                  y: window.innerHeight + 20,
                  opacity: 0,
                  rotate: Math.random() * 360,
                }}
                transition={{
                  duration: 4,
                  ease: "easeIn",
                }}
                className="fixed w-2 h-2 rounded-full"
                style={{
                  backgroundColor: [
                    "#FFD700",
                    "#FF6B6B",
                    "#4ECDC4",
                    "#45B7D1",
                    "#FFA07A",
                    "#98D8C8",
                  ][Math.floor(Math.random() * 6)],
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* =============== CELEBRATION MODAL =============== */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
            onClick={() => setShowCelebration(false)}
          >
            <motion.div
              initial={{ scale: 0, rotateX: -180 }}
              animate={{ scale: 1, rotateX: 0 }}
              exit={{ scale: 0, rotateX: 180 }}
              transition={{ type: "spring", damping: 15, stiffness: 300 }}
              className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-3xl p-6 max-w-sm mx-4 shadow-2xl border-4 border-yellow-400 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowCelebration(false)}
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>

              {/* Trophy/Stars */}
              <div className="text-center mb-4">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="text-6xl mb-4"
                >
                  ⭐
                </motion.div>
              </div>

              {/* Rank Badge */}
              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring" }}
                  className="inline-block bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-6 py-2 rounded-full text-xl font-bold"
                >
                  🏆 #{topThreeRank} Top Rated
                </motion.div>
              </div>

              <motion.h2
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-3xl font-bold text-center text-gray-800 mb-4"
              >
                Congratulations! 🎉
              </motion.h2>

              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-center text-gray-700 text-lg mb-4"
              >
                You're one of the <strong>Top 3 Most Rated Students</strong> on
                WorkHive!
              </motion.p>

              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="bg-white rounded-2xl p-4 mb-6 border-2 border-yellow-300"
              >
                <p className="text-center text-gray-800 font-semibold text-lg">
                  Your Rating: <span className="text-orange-600">{averageRating.toFixed(2)} ⭐</span>
                </p>
              </motion.div>

              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-center text-gray-600 text-sm mb-6"
              >
                Keep delivering excellent work and maintain your standing as a
                top performer!
              </motion.p>

              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                onClick={() => setShowCelebration(false)}
                className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white font-bold py-3 rounded-xl transition"
              >
                Keep it up! 💪
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =============== REST OF COMPONENT =============== */}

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
                {activeProjectsCount} Active Projects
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
              <h3 className="mt-3 text-xl font-semibold">
                {averageRating || 0} Rating
              </h3>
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
                ₹{totalEarned.toLocaleString("en-IN")} Earned
              </h3>
              <p className="text-gray-600 text-sm">
                Total earnings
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
            link: "/StudentInbox",
          },
          {
            icon: <Wallet className="w-14 h-14 text-green-600" />,
            title: "Payments",
            desc: "Secure and guaranteed payments.",
            link:"/StudentPayments",  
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
