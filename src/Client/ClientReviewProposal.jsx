import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  Briefcase,
  IndianRupee,
  User,
  Mail
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { useNavigate } from "react-router-dom";

/* 🔹 IMPORT REUSABLE HEADER & FOOTER */
import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";

export default function ClientReviewProposals() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchClientProjects();
  }, []);

  /* ---------------- FETCH PROJECTS WITH PROPOSALS ---------------- */
  const fetchClientProjects = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/project/client/projects-with-bids",
        { withCredentials: true }
      );
      setProjects(res.data);
    } catch (err) {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- ACCEPT / REJECT PROPOSAL ---------------- */
  const updateProposalStatus = async (bid_id, status) => {
    try {
      await axios.put(
        "http://localhost:5000/api/project/proposal/update-status",
        { bid_id, status },
        { withCredentials: true }
      );

      toast.success(`Proposal ${status}`);
      fetchClientProjects();
    } catch (err) {
      toast.error("Action failed");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">

      <ClientHeader />
      <Toaster position="top-right" />

      {/* CONTENT */}
      <div className="pt-32 pb-16 max-w-7xl mx-auto px-6 space-y-8">

        {loading && (
          <p className="text-center text-gray-500">
            Loading your projects...
          </p>
        )}

        {!loading && projects.length === 0 && (
          <p className="text-center text-gray-500">
            No projects posted yet
          </p>
        )}

        {projects.map((project) => (
          <motion.div
            key={project.project_id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-xl border p-6"
          >
            {/* PROJECT INFO */}
            <div className="mb-4">
              <h2 className="text-2xl font-semibold flex items-center gap-2">
                <Briefcase /> {project.title}
              </h2>

              <p className="text-gray-600 text-sm mt-2">
                {project.description}
              </p>

              <div className="flex items-center gap-2 mt-2 text-gray-700">
                <IndianRupee size={16} /> {project.budget}
              </div>
            </div>

            {/* PROPOSALS */}
            <h3 className="text-lg font-semibold mb-3">
              Proposals Received
            </h3>

            {project.proposals.length === 0 ? (
              <p className="text-sm text-gray-500">
                No proposals yet
              </p>
            ) : (
              <div className="space-y-4">
                {project.proposals.map((bid) => (
                  <div
                    key={bid.bid_id}
                    className="border rounded-2xl p-4 bg-gray-50"
                  >
                    {/* STUDENT INFO */}
                    <div className="flex flex-col md:flex-row md:justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-2 font-medium">
                          <User size={16} /> {bid.student_name}
                        </p>
                        <p className="flex items-center gap-2 text-sm text-gray-500">
                          <Mail size={14} /> {bid.student_email}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 font-semibold text-gray-700">
                        <IndianRupee size={16} /> {bid.bid_amount}
                      </div>
                    </div>

                    {/* COVER LETTER */}
                    <p className="text-sm text-gray-600 mt-3 font-semibold">
                      Cover Letter:
                    </p>
                    <p className="text-sm text-gray-700 mt-1">
                      {bid.cover_letter}
                    </p>

                    {/* STATUS */}
                    <p className="mt-2 text-sm">
                      Status:
                      <span
                        className={`ml-2 font-semibold ${
                          bid.proposal_status === "accepted"
                            ? "text-green-600"
                            : bid.proposal_status === "rejected"
                            ? "text-red-600"
                            : "text-yellow-600"
                        }`}
                      >
                        {bid.proposal_status}
                      </span>
                    </p>

                    {/* ACTION BUTTONS */}
                    {bid.proposal_status === "pending" && (
                      <div className="flex flex-wrap gap-3 mt-4">
                        <button
                          onClick={() =>
                            updateProposalStatus(bid.bid_id, "accepted")
                          }
                          className="px-4 py-2 rounded-xl bg-green-600 text-white hover:bg-green-700"
                        >
                          Accept
                        </button>

                        <button
                          onClick={() =>
                            updateProposalStatus(bid.bid_id, "rejected")
                          }
                          className="px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700"
                        >
                          Reject
                        </button>

                     {/*   <button
                          onClick={() =>
                            navigate(`/student-profile/${bid.student_id}`)
                          }
                          className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                        >
                          View Profile
                        </button>*/}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <Footer />
    </div>
  );
}
