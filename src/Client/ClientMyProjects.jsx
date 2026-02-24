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
import ClientHeader from "./ClientHeader"; // ✅ CLIENT HEADER

export default function ClientMyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  /* ================= FETCH CLIENT PROJECTS ================= */
  useEffect(() => {
    fetchClientProjects();
  }, []);

  const fetchClientProjects = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/project/client/my-projects",
        { withCredentials: true }
      );
      setProjects(res.data);
    } catch (err) {
      console.error("Failed to fetch client projects", err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= FILTER PROJECTS ================= */
  const activeProjects = projects.filter(
    (p) =>
      p.status === "open" ||
      p.status === "assigned" ||
      p.status === "in_progress"
  );

  const completedProjects = projects.filter(
    (p) => p.status === "completed"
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
      
      {/* ✅ CLIENT HEADER */}
      <ClientHeader />

      <div className="px-6 pt-32 pb-12">

        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto mb-12"
        >
          <h1 className="text-4xl font-extrabold text-purple-700">
            My Projects
          </h1>
          <p className="text-gray-500 mt-2 text-lg">
            Projects posted and managed by you
          </p>
        </motion.div>

        {/* ================= ACTIVE PROJECTS ================= */}
        <section className="max-w-7xl mx-auto mb-16">
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-6">
            <Clock className="text-purple-600" /> Active Projects
          </h2>

          {activeProjects.length === 0 ? (
            <p className="text-gray-500">No active projects.</p>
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
                    navigate(`/ClientProjectDetails/${project.project_id}`)
                  }
                  className="cursor-pointer bg-white rounded-3xl shadow-xl border border-gray-200 p-6"
                >
                  <ClipboardList className="w-10 h-10 text-purple-600" />

                  <h3 className="mt-4 text-xl font-semibold">
                    {project.title}
                  </h3>

                  <p className="text-gray-600 mt-2 flex items-center gap-2">
                    <User size={16} /> Student: {project.student_name || "Not Assigned"}
                  </p>

                  <span className="inline-block mt-4 px-4 py-1 text-sm rounded-full bg-purple-100 text-purple-700">
                    {project.status.replace("_", " ").toUpperCase()}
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
            <p className="text-gray-500">No completed projects.</p>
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
                    Student: {project.student_name || "N/A"}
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
