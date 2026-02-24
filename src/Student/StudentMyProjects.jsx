import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import StudentHeader from "./StudentHeader"; // ✅ HEADER IMPORT

export default function StudentMyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  /* ================= FETCH MY PROJECTS ================= */
  useEffect(() => {
    fetchMyProjects();
  }, []);

  const fetchMyProjects = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/project/student/my-projects",
        { withCredentials: true }
      );
      setProjects(res.data);
    } catch (err) {
      console.error("Failed to fetch projects", err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= FILTER PROJECTS ================= */
  const activeProjects = projects.filter(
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

  const completedProjects = projects.filter(
    (p) => {
      if (p.status !== "completed") return false;
      // If project has tasks, only show as completed if all tasks are completed
      if (Array.isArray(p.tasks) && p.tasks.length > 0) {
        return p.tasks.every((t) => t.status === "completed");
      }
      // If no tasks, treat as not completed
      return false;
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
         {/*} <p className="text-gray-500 mt-2 text-lg">
            Projects assigned to you by clients
          </p>*/}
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
              {activeProjects.map((project, idx) => (
                <motion.div
                  key={project.project_id}
                  whileHover={{ scale: 1.05, y: -5 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  onClick={() =>
                    navigate(`/StudentProjectTasks/${project.project_id}`)
                  }
                  className="cursor-pointer bg-white rounded-3xl shadow-xl border border-gray-200 p-6"
                >
                  <ClipboardList className="w-10 h-10 text-indigo-600" />

                  <h3 className="mt-4 text-xl font-semibold">
                    {project.title}
                  </h3>

                  <p className="text-gray-600 mt-2 flex items-center gap-2">
                    <User size={16} /> Client: {project.client_name || "Unknown"}
                  </p>

                  <span className="inline-block mt-4 px-4 py-1 text-sm rounded-full bg-blue-100 text-blue-700">
                    {project.status === "assigned"
                      ? "Assigned"
                      : "In Progress"}
                  </span>
                </motion.div>
              ))}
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
              {completedProjects.map((project, idx) => (
                <motion.div
                  key={project.project_id}
                  whileHover={{ scale: 1.03 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-green-50 rounded-3xl shadow border border-green-200 p-6"
                >
                  <CheckCircle2 className="w-10 h-10 text-green-600" />

                  <h3 className="mt-4 text-xl font-semibold">
                    {project.title}
                  </h3>

                  <p className="text-gray-600 mt-2">
                    Client: {project.client_name || "Unknown"}
                  </p>

                  <span className="inline-block mt-4 px-4 py-1 text-sm rounded-full bg-green-200 text-green-800">
                    Completed
                  </span>
                </motion.div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
