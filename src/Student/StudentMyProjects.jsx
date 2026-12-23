import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  User,
  Star,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import StudentHeader from "./StudentHeader"; // ✅ HEADER IMPORT

export default function StudentMyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectRatings, setProjectRatings] = useState({}); // Store ratings by project_id
  const [projectMode, setProjectMode] = useState("individual"); // Toggle between individual/team
  const navigate = useNavigate();

  /* ================= HELPER FUNCTIONS ================= */
  /**
   * Check if a project was completed late (completion date past deadline)
   * Deadline logic:
   * - On-time: Complete on or before 11:59 PM on the deadline date
   * - Grace Period: Complete between 12:01 AM next day to 11:59 PM 2 days later
   * - Late: Complete after grace period
   */
  const isProjectCompletedLate = (deadline, endDate) => {
    if (!deadline || !endDate) return false;
    const deadlineDate = new Date(deadline);
    // Set deadline to end of day (11:59:59 PM)
    deadlineDate.setHours(23, 59, 59, 999);
    const completionDate = new Date(endDate);
    return completionDate > deadlineDate;
  };

  /**
   * Check if project completion is within grace period
   * Grace Period: 12:01 AM next day to 11:59 PM 2 days after deadline
   * Example: Deadline 21/3/2026 → Grace: 22/3 12:01 AM to 24/3 11:59 PM
   */
  const isWithinGracePeriod = (deadline, endDate) => {
    if (!deadline || !endDate) return false;
    const deadlineDate = new Date(deadline);
    // Set deadline to end of day (11:59:59 PM)
    deadlineDate.setHours(23, 59, 59, 999);
    
    // Grace period starts at 12:01 AM next day
    const gracePeriodStart = new Date(deadlineDate);
    gracePeriodStart.setMilliseconds(1000); // 12:00:00.001 AM next day
    
    // Grace period ends at 11:59:59 PM, 2 days after deadline
    const gracePeriodEnd = new Date(deadlineDate);
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 2);
    gracePeriodEnd.setHours(23, 59, 59, 999);
    
    const completionDate = new Date(endDate);
    return completionDate > deadlineDate && completionDate <= gracePeriodEnd;
  };

  /**
   * Calculate payment based on whether project was completed late
   * On-time: 100% payment
   * Grace Period or Late: 75% payment (25% reduced)
   */
  const calculatePayment = (budget, deadline, endDate) => {
    if (!deadline || !endDate) return { paymentAmount: budget, paymentPercent: 100, isLate: false };
    
    const isLate = isProjectCompletedLate(deadline, endDate);
    if (isLate) {
      return {
        paymentAmount: budget * 0.75,
        paymentPercent: 75,
        isLate: true,
        deductedAmount: budget * 0.25,
      };
    }
    return { paymentAmount: budget, paymentPercent: 100, isLate: false };
  };

  /* ================= FETCH MY PROJECTS ================= */
  useEffect(() => {
    fetchMyProjects();
  }, []);

  const fetchMyProjects = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/project/student/my-projects"),
        { withCredentials: true }
      );
      setProjects(res.data);
      
      // Fetch ratings for completed projects
      const completedProjects = res.data.filter(
        (p) => {
          if (p.status !== "completed") return false;
          if (Array.isArray(p.tasks) && p.tasks.length > 0) {
            return p.tasks.every((t) => t.status === "completed");
          }
          return true;
        }
      );

      // Fetch ratings for each completed project
      const ratingsMap = {};
      for (const project of completedProjects) {
        try {
          const ratingRes = await axios.get(
            apiUrl(`/api/ratings/project/${project.project_id}`),
            { withCredentials: true }
          );
          if (ratingRes.data && ratingRes.data.length > 0) {
            ratingsMap[project.project_id] = ratingRes.data[0]; // Get first rating
          }
        } catch (err) {
          console.error(`Failed to fetch rating for project ${project.project_id}:`, err);
        }
      }
      setProjectRatings(ratingsMap);
    } catch (err) {
      console.error("Failed to fetch projects", err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= FILTER PROJECTS ================= */
  const filteredProjects = projects.filter(p => p.project_type === projectMode);

  const activeProjects = filteredProjects.filter(
    (p) => {
      // If project has tasks, show as active if any task is not completed
      if (Array.isArray(p.tasks) && p.tasks.length > 0) {
        // If at least one task is not completed, project is active
        return p.tasks.some((t) => t.status !== "completed");
      }
      // Fallback to status
      return p.status === "assigned" || p.status === "in_progress";
    }
  );

  const completedProjects = filteredProjects.filter(
    (p) => {
      if (p.status !== "completed") return false;
      // If project has tasks, only show as completed if all tasks are completed
      if (Array.isArray(p.tasks) && p.tasks.length > 0) {
        return p.tasks.every((t) => t.status === "completed");
      }
      // If no tasks, treat as completed
      return true;
    }
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl">
        Loading projects...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      
      {/* ✅ STUDENT HEADER */}
      <StudentHeader />

      <div className="px-6 pt-32 pb-12">

        {/* HEADER SECTION */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto mb-12"
        >
          <h1 className="text-4xl font-extrabold text-blue-700">
            My Projects
          </h1>
         {/* <p className="text-gray-500 mt-2 text-lg">
            Projects assigned to you by clients
          </p> */}

          {/* ================= TOGGLE BUTTON ================= */}
          <div className="flex gap-4 mt-6">
            <button
              onClick={() => setProjectMode("individual")}
              className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 ${
                projectMode === "individual"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              Individual
            </button>
            <button
              onClick={() => setProjectMode("team")}
              className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 ${
                projectMode === "team"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              Team
            </button>
          </div>
        </motion.div>

        {/* ================= ACTIVE PROJECTS ================= */}
        <section className="max-w-7xl mx-auto mb-16">
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-6">
            <Clock className="text-blue-600" /> Active Projects
          </h2>

          {activeProjects.length === 0 ? (
            <p className="text-gray-500">
              No active projects yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {activeProjects.map((project, idx) => {
                // For ACTIVE projects: check if deadline has passed (vs current date)
                const deadlineDate = project.deadline ? new Date(project.deadline) : null;
                if (deadlineDate) deadlineDate.setHours(23, 59, 59, 999);
                const currentDate = new Date();
                const isPastDeadline = deadlineDate && currentDate > deadlineDate;
                const gracePeriodEnd = deadlineDate ? new Date(deadlineDate) : null;
                if (gracePeriodEnd) {
                  gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 2);
                  gracePeriodEnd.setHours(23, 59, 59, 999);
                }
                const withinActiveGrace = isPastDeadline && currentDate <= gracePeriodEnd;
                
                return (
                  <motion.div
                    key={project.project_id}
                    whileHover={{ scale: 1.05, y: -5 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() =>
                      navigate(`/StudentProjectTasks/${project.project_id}`)
                    }
                    className="cursor-pointer bg-white rounded-3xl shadow-xl p-6 transition-colors relative overflow-hidden"
                  >
                    {/* Late Badge */}
                    {isPastDeadline && (
                      <div className="absolute top-0 right-0">
                        <div className={`px-4 py-2 rounded-bl-2xl font-semibold text-white flex items-center gap-1 ${
                          withinActiveGrace ? "bg-orange-500" : "bg-red-600"
                        }`}>
                          <AlertCircle size={16} />
                          {withinActiveGrace ? "Grace Period" : "LATE"}
                        </div>
                      </div>
                    )}

                    <ClipboardList className="w-10 h-10 text-blue-600" />

                    <h3 className="mt-4 text-xl font-semibold text-gray-800">
                      {project.title}
                    </h3>

                    <p className="text-gray-600 mt-2 flex items-center gap-2">
                      <User size={16} /> Client: {project.client_name || "Unknown"}
                    </p>

                    {/* Deadline and Status Info */}
                    <div className="mt-4 space-y-2">
                      <p className="text-sm text-gray-600">
                        <span className="font-semibold">Deadline:</span> {project.deadline ? new Date(project.deadline).toLocaleDateString() : "N/A"}
                      </p>
                      {isPastDeadline && (
                        <div className={`p-2 rounded-lg text-sm ${withinActiveGrace ? "bg-orange-100 text-orange-700 border border-orange-300" : "bg-red-100 text-red-700 border border-red-300"}`}>
                          {withinActiveGrace ? (
                            <p><span className="font-semibold">⏰ Grace Period Active</span> - 2 days after deadline<br/>Complete soon or payment will be reduced to ₹{(project.budget * 0.75).toLocaleString()} (75%)</p>
                          ) : (
                            <p><span className="font-semibold">❌ Project Overdue</span><br/>Payment will be reduced to ₹{(project.budget * 0.75).toLocaleString()} (75%)</p>
                          )}
                        </div>
                      )}
                    </div>

                    <span className="inline-block mt-4 px-4 py-1 text-sm rounded-full bg-blue-200 text-blue-800 font-semibold">
                      {project.status === "assigned"
                        ? " Assigned"
                        : " In Progress"}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= COMPLETED PROJECTS ================= */}
        <section className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-6">
            <CheckCircle2 className="text-green-600" /> Completed Projects
          </h2>

          {completedProjects.length === 0 ? (
            <p className="text-gray-500">
              No completed projects yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {completedProjects.map((project, idx) => {
                const rating = projectRatings[project.project_id];
                // For COMPLETED projects: check if end_date is after deadline
                const isLate = isProjectCompletedLate(project.deadline, project.end_date);
                const withinGrace = isWithinGracePeriod(project.deadline, project.end_date);
                const payment = calculatePayment(project.budget, project.deadline, project.end_date);
                
                // Calculate days late for display
                let daysLate = 0;
                let statusMessage = "";
                if (isLate && project.deadline && project.end_date) {
                  const deadlineDate = new Date(project.deadline);
                  deadlineDate.setHours(23, 59, 59, 999);
                  const completionDate = new Date(project.end_date);
                  daysLate = Math.ceil((completionDate - deadlineDate) / (1000 * 60 * 60 * 24));
                  
                  if (withinGrace) {
                    statusMessage = `⏰ Completed within grace period (+${daysLate} days) - 75% payment`;
                  } else {
                    statusMessage = `❌ Completed ${daysLate} days late (grace period expired) - 75% payment`;
                  }
                }
                
                return (
                  <motion.div
                    key={project.project_id}
                    whileHover={{ scale: 1.03 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`rounded-3xl shadow border p-6 ${
                      isLate ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <CheckCircle2 className={`w-10 h-10 ${isLate ? "text-red-600" : "text-green-600"}`} />
                      {isLate && (
                        <span className={`px-3 py-1 text-xs rounded-full font-bold text-white ${
                          withinGrace ? "bg-orange-500" : "bg-red-600"
                        }`}>
                          {withinGrace ? "Grace Period" : "LATE"}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-xl font-semibold text-gray-800">
                      {project.title}
                    </h3>

                    <p className="text-gray-600 mt-2">
                      Client: {project.client_name || "Unknown"}
                    </p>

                    {/* Late/Grace Period Info */}
                    {isLate && (
                      <div className={`mt-3 p-3 rounded-lg text-sm font-semibold ${
                        withinGrace 
                          ? "bg-orange-100 text-orange-700 border border-orange-300"
                          : "bg-red-100 text-red-700 border border-red-300"
                      }`}>
                        {statusMessage}
                      </div>
                    )}

                    {/* Rating Display */}
                    {rating && rating.ratings ? (
                      <div className="mt-4 p-4 bg-white rounded-xl border-2 border-yellow-200">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                size={18}
                                className={
                                  i < Math.round(rating.ratings)
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-gray-300"
                                }
                              />
                            ))}
                          </div>
                          <span className="font-bold text-lg text-gray-800">
                            {rating.ratings.toFixed(1)}/5
                          </span>
                        </div>
                        {rating.feedback && (
                          <p className="text-sm text-gray-600 italic">
                            "{rating.feedback}"
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-4 p-4 bg-white rounded-xl text-center text-gray-600 text-sm font-medium border border-gray-300">
                        No rating received yet
                      </div>
                    )}

                    <span className={`inline-block mt-4 px-4 py-1 text-sm rounded-full font-semibold ${
                      isLate 
                        ? "bg-red-300 text-red-900"
                        : "bg-green-300 text-green-900"
                    }`}>
                      {isLate ? "⚠️ Completed Late" : "✅ Completed On Time"}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
