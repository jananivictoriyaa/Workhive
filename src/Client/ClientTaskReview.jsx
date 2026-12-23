import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

/* 🔹 IMPORT REUSABLE HEADER & FOOTER */
import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";

export default function ClientTaskReview() {
  const navigate = useNavigate();
  const [projectsList, setProjectsList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjectsList();
  }, []);

  const fetchProjectsList = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/project/client/projects-with-bids"),
        { withCredentials: true }
      );

      // Show only projects with accepted proposals
      const activeProjects = res.data.filter(
        (p) =>
          p.proposals &&
          p.proposals.some(
            (bid) => bid.proposal_status === "accepted"
          )
      );

      setProjectsList(activeProjects);
    } catch (err) {
      console.error("Error fetching projects:", err);
      toast.error("Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- LOADING STATE ---------------- */
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <ClientHeader />
        <div className="flex items-center justify-center h-[70vh] text-gray-500">
          <Loader2 className="animate-spin mr-2" /> Loading...
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      <ClientHeader />
      <Toaster position="top-right" />

      {/* CONTENT */}
      <div className="pt-32 pb-16 px-6">
        <div className="max-w-7xl mx-auto">

          {/* BACK BUTTON */}
          <button
            onClick={() => navigate("/ClientHome")}
            className="flex items-center text-gray-600 hover:text-blue-600 transition mb-6"
          >
            <ArrowLeft size={20} className="mr-2" /> Dashboard
          </button>

          <h1 className="text-3xl font-bold text-gray-800 mb-8">
            Track Project Progress
          </h1>

          {projectsList.length === 0 ? (
            <p className="text-gray-500">
              No active projects found.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projectsList.map((p) => (
                <motion.div
                  key={p.project_id}
                  whileHover={{ scale: 1.03 }}
                  className="bg-white p-6 rounded-2xl shadow-md cursor-pointer border border-gray-100 hover:border-blue-200 transition"
                  onClick={() =>
                    navigate(
                      `/ClientProjectProgress/${p.project_id}`
                    )
                  }
                >
                  <h2 className="text-xl font-bold text-gray-800 mb-2">
                    {p.title}
                  </h2>

                  <p className="text-gray-600 text-sm line-clamp-2 mb-4">
                    {p.description}
                  </p>

                  <div className="flex justify-between items-center mt-4">
                    <span className="text-blue-600 font-medium text-sm">
                      View Tasks & Progress
                    </span>
                    <ArrowLeft
                      className="rotate-180 text-blue-600"
                      size={16}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
