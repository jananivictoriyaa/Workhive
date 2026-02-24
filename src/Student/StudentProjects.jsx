import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { Briefcase, IndianRupee, User, Calendar, Filter } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import StudentHeader from "./StudentHeader";

export default function StudentProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);

  const [filters, setFilters] = useState({
    minBudget: "",
    maxBudget: "",
    skill: "",
    deadline: "",
  });

  /* ================= FETCH PROJECTS ================= */
  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/project/student",
        { withCredentials: true }
      );

      const enriched = res.data.map((p) => ({
        ...p,
        showBidBox: false,
        coverLetter: "",
        bidAmount: "",
      }));

      setProjects(enriched);
    } catch (err) {
      console.error("Failed to fetch projects:", err);
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  /* ================= SEND BID ================= */
  const handleSendBid = async (project_id, coverLetter, bidAmount) => {
    if (!coverLetter) return toast.error("Cover letter required");
    if (coverLetter.trim().split(/\s+/).length > 75)
      return toast.error("Max 75 words allowed");
    if (!bidAmount || bidAmount <= 0)
      return toast.error("Bid amount must be greater than zero");

    try {
      await axios.post(
        "http://localhost:5000/api/project/student/bid",
        {
          project_id,
          cover_letter: coverLetter,
          bid_amount: Number(bidAmount),
        },
        { withCredentials: true }
      );

      toast.success("Bid sent");

      setProjects((prev) =>
        prev.map((p) =>
          p.project_id === project_id
            ? {
                ...p,
                hasBid: true,
                showBidBox: false,
                coverLetter: "",
                bidAmount: "",
              }
            : p
        )
      );
    } catch (err) {
      console.error("Bid Error:", err);
      const errorMsg = err.response?.data?.message || err.message || "Failed to send bid";
      toast.error(errorMsg);
    }
  };

  /* ================= FILTER ================= */
  const filteredProjects = projects.filter((p) => {
    if (filters.skill && !p.skills?.includes(filters.skill)) return false;
    if (filters.deadline && new Date(p.deadline) > new Date(filters.deadline))
      return false;
    if (filters.minBudget && p.budget < filters.minBudget) return false;
    if (filters.maxBudget && p.budget > filters.maxBudget) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-100">
      <Toaster position="top-right" />
      <StudentHeader />

      <div className="max-w-7xl mx-auto px-6 mt-6">
        {/* FILTER BUTTON */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-full"
          >
            <Filter size={16} /> Filter
          </button>
        </div>

        {/* FILTER PANEL */}
        {filterOpen && (
          <div className="bg-white p-4 rounded-2xl shadow mb-6 grid grid-cols-1 md:grid-cols-5 gap-4">
            <input
              type="number"
              placeholder="Min Budget"
              className="border rounded-xl p-2"
              value={filters.minBudget}
              onChange={(e) =>
                setFilters({ ...filters, minBudget: e.target.value })
              }
            />
            <input
              type="number"
              placeholder="Max Budget"
              className="border rounded-xl p-2"
              value={filters.maxBudget}
              onChange={(e) =>
                setFilters({ ...filters, maxBudget: e.target.value })
              }
            />
            <input
              type="text"
              placeholder="Skill"
              className="border rounded-xl p-2"
              value={filters.skill}
              onChange={(e) =>
                setFilters({ ...filters, skill: e.target.value })
              }
            />
            <input
              type="date"
              className="border rounded-xl p-2"
              value={filters.deadline}
              onChange={(e) =>
                setFilters({ ...filters, deadline: e.target.value })
              }
            />
          </div>
        )}

        {loading && <p className="text-center">Loading projects...</p>}

        {/* PROJECT CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <motion.div
              key={project.project_id}
              className="bg-white rounded-3xl shadow-xl p-6 flex flex-col justify-between"
            >
              <div>
                <h3 className="text-2xl font-semibold mb-2 flex gap-2">
                  <Briefcase size={20} /> {project.title}
                </h3>

                <p className="text-sm text-gray-600 mb-2">
                  {project.description}
                </p>

                <p className="text-sm mb-2">
                  <strong>Skills:</strong>{" "}
                  {project.skills?.length
                    ? project.skills.join(", ")
                    : "Not specified"}
                </p>

                <div className="flex items-center gap-2 mb-2">
                  <IndianRupee size={16} /> {project.budget}
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <Calendar size={16} />{" "}
                  {new Date(project.deadline).toLocaleDateString()}
                </div>

                <div className="flex items-center gap-2 text-sm mt-2">
                  <User size={16} /> {project.client_name}
                </div>
              </div>

              {/* BID SECTION */}
              {project.hasBid ? (
                <button
                  disabled
                  className="mt-6 bg-gray-400 text-white py-2 rounded-full"
                >
                  Bid Sent
                </button>
              ) : !project.showBidBox ? (
                <button
                  onClick={() =>
                    setProjects((prev) =>
                      prev.map((p) =>
                        p.project_id === project.project_id
                          ? { ...p, showBidBox: true }
                          : p
                      )
                    )
                  }
                  className="mt-6 bg-blue-600 text-white py-2 rounded-full"
                >
                  Bid
                </button>
              ) : (
                <div className="mt-4 space-y-3">
                  <textarea
                    className="w-full border rounded-xl p-2"
                    placeholder="Cover letter (max 75 words)"
                    rows={3}
                    value={project.coverLetter}
                    onChange={(e) => {
                      const words = e.target.value.trim().split(/\s+/).length;
                      if (words <= 75) {
                        setProjects((prev) =>
                          prev.map((p) =>
                            p.project_id === project.project_id
                              ? { ...p, coverLetter: e.target.value }
                              : p
                          )
                        );
                      }
                    }}
                  />

                  <input
                    type="number"
                    min="1"
                    placeholder="Bid Amount"
                    className="w-full border rounded-xl p-2"
                    value={project.bidAmount}
                    onChange={(e) =>
                      setProjects((prev) =>
                        prev.map((p) =>
                          p.project_id === project.project_id
                            ? { ...p, bidAmount: e.target.value }
                            : p
                        )
                      )
                    }
                  />

                  <button
                    onClick={() =>
                      handleSendBid(
                        project.project_id,
                        project.coverLetter,
                        project.bidAmount
                      )
                    }
                    className="w-full bg-green-600 text-white py-2 rounded-full"
                  >
                    Submit Bid
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
