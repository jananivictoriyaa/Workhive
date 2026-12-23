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
  Eye,
  Crown,
  AlertCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import ClientHeader from "./ClientHeader";

export default function ClientMyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clientSubscription, setClientSubscription] = useState(null);

  const [showRating, setShowRating] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [expandedTeamProjects, setExpandedTeamProjects] = useState({});

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [projectToCancel, setProjectToCancel] = useState(null);
  const [ratedMembers, setRatedMembers] = useState({}); // { "project_id-student_id": true }
  const [teamMembersCache, setTeamMembersCache] = useState({}); // { project_id: [...members] }
  const [loadingMembers, setLoadingMembers] = useState({}); // { project_id: bool }

  const navigate = useNavigate();

  /* ================= GRACE PERIOD HELPERS ================= */
  /**
   * Check if a project is in grace period
   * Grace Period: 12:01 AM next day to 11:59 PM 2 days after deadline
   */
  const isInGracePeriod = (deadline) => {
    if (!deadline) return false;
    const deadlineDate = new Date(deadline);
    deadlineDate.setHours(23, 59, 59, 999);
    
    const gracePeriodEnd = new Date(deadlineDate);
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 2);
    gracePeriodEnd.setHours(23, 59, 59, 999);
    
    const currentDate = new Date();
    return currentDate > deadlineDate && currentDate <= gracePeriodEnd;
  };

  /**
   * Check if a project is late (deadline has passed)
   */
  const isProjectLate = (deadline) => {
    if (!deadline) return false;
    const deadlineDate = new Date(deadline);
    deadlineDate.setHours(23, 59, 59, 999);
    
    const currentDate = new Date();
    return currentDate > deadlineDate;
  };

  /**
   * Check if grace period has expired
   * After 11:59 PM 2 days after deadline
   */
  const isGraceExpired = (deadline) => {
    if (!deadline) return false;
    const deadlineDate = new Date(deadline);
    deadlineDate.setHours(23, 59, 59, 999);
    
    const gracePeriodEnd = new Date(deadlineDate);
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 2);
    gracePeriodEnd.setHours(23, 59, 59, 999);
    
    const currentDate = new Date();
    return currentDate > gracePeriodEnd;
  };

  /**
   * Get days remaining in grace period
   */
  const getDaysRemainingInGrace = (deadline) => {
    if (!deadline) return 0;
    const deadlineDate = new Date(deadline);
    deadlineDate.setHours(23, 59, 59, 999);
    
    const gracePeriodEnd = new Date(deadlineDate);
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 2);
    
    const currentDate = new Date();
    const daysRemaining = Math.ceil((gracePeriodEnd - currentDate) / (1000 * 60 * 60 * 24));
    return Math.max(0, daysRemaining);
  };

  /**
   * Calculate reduced amount due to late project (25% reduction)
   */
  const getReducedBidAmount = (bidAmount) => {
    return Math.round(bidAmount * 0.75);
  };

  useEffect(() => {
    fetchClientProjects();
    fetchClientSubscription();
  }, []);

  const fetchClientSubscription = async () => {
    try {
      const res = await axios.get(apiUrl("/api/subscriptions/client-access"), {
        withCredentials: true,
      });
      setClientSubscription(res.data);
    } catch (err) {
      console.error("Failed to fetch subscription:", err);
      setClientSubscription(null);
    }
  };

  /* ================= FETCH TEAM MEMBERS FOR A PROJECT ================= */
  const fetchTeamMembers = async (projectId) => {
    if (teamMembersCache[projectId]) return; // already fetched
    setLoadingMembers((prev) => ({ ...prev, [projectId]: true }));
    try {
      const res = await axios.get(
        apiUrl(`/api/project/team/members/${projectId}`),
        { withCredentials: true }
      );
      const members = res.data || [];
      setTeamMembersCache((prev) => ({ ...prev, [projectId]: members }));

      // Check which members have already been rated for this project
      const ratingChecks = await Promise.all(
        members.map((m) =>
          axios
            .get(apiUrl(`/api/ratings/project/${projectId}`), { withCredentials: true })
            .then((r) => r.data)
            .catch(() => [])
        )
      );
      // ratingChecks[0] has all ratings for this project — use the first result
      const existingRatings = ratingChecks[0] || [];
      const ratedStudentIds = new Set(existingRatings.map((r) => r.student_id));

      setRatedMembers((prev) => {
        const updated = { ...prev };
        members.forEach((m) => {
          if (ratedStudentIds.has(m.student_id)) {
            updated[`${projectId}-${m.student_id}`] = true;
          }
        });
        return updated;
      });
    } catch (err) {
      console.error("Failed to fetch team members:", err);
      setTeamMembersCache((prev) => ({ ...prev, [projectId]: [] }));
    } finally {
      setLoadingMembers((prev) => ({ ...prev, [projectId]: false }));
    }
  };

  const fetchClientProjects = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/project/client/my-projects"),
        { withCredentials: true }
      );
      // ensure boolean field exists for backwards compatibility
      const normalized = res.data.map((p) => ({
        ...p,
        alreadyRated: !!p.alreadyRated,
      }));
      setProjects(normalized);

      // Pre-populate ratedMembers: for team projects where alreadyRated is true,
      // mark all members as rated (best-effort from existing data)
      const preRated = {};
      normalized.forEach((p) => {
        if (p.project_type === "team" && p.alreadyRated && p.team_members) {
          p.team_members.forEach((m) => {
            preRated[`${p.project_id}-${m.student_id}`] = true;
          });
        }
      });
      setRatedMembers(preRated);
    } catch (err) {
      console.error("Failed to fetch client projects", err);
      toast.error("Failed to fetch projects!");
    } finally {
      setLoading(false);
    }
  };

  const activeProjects = projects.filter(
    (p) =>
      p.status === "open" ||
      p.status === "assigned" ||
      p.status === "in_progress"
  );

  const completedProjects = projects.filter((p) => p.status === "completed");

  const submitRating = async () => {
    try {
      if (selectedProject.project_type === "team") {
        // For team projects, check if we're rating a specific individual member or all members
        if (selectedProject.individualMember) {
          // Rate just this individual team member
          await axios.post(
            apiUrl("/api/ratings"),
            {
              project_id: selectedProject.project_id,
              client_id: selectedProject.requester_id,
              student_id: selectedProject.individualMember.student_id,
              ratings: rating,
              feedback,
            },
            { withCredentials: true }
          );
        } else {
          // Fallback: rate all team members with the same rating
          const memberIds = selectedProject.team_members && selectedProject.team_members.length > 0
            ? selectedProject.team_members.map(m => m.student_id)
            : [selectedProject.team_leader_id, ...(selectedProject.team_member_ids || [])];
          
          for (const studentId of memberIds) {
            await axios.post(
              apiUrl("/api/ratings"),
              {
                project_id: selectedProject.project_id,
                client_id: selectedProject.requester_id,
                student_id: studentId,
                ratings: rating,
                feedback,
              },
              { withCredentials: true }
            );
          }
        }
      } else {
        // For individual projects, rate the single student
        await axios.post(
          apiUrl("/api/ratings"),
          {
            project_id: selectedProject.project_id,
            client_id: selectedProject.requester_id,
            student_id: selectedProject.assignee_id,
            ratings: rating,
            feedback,
          },
          { withCredentials: true }
        );
      }

      toast.success("Rating submitted successfully!");

      // Track rated member (for team projects)
      if (selectedProject.individualMember) {
        const key = `${selectedProject.project_id}-${selectedProject.individualMember.student_id}`;
        setRatedMembers((prev) => ({ ...prev, [key]: true }));
      } else {
        // Mark project as already rated (individual projects)
        setProjects((prev) =>
          prev.map((proj) =>
            proj.project_id === selectedProject.project_id
              ? { ...proj, alreadyRated: true }
              : proj
          )
        );
      }

      setShowRating(false);
      setRating(0);
      setFeedback("");
    } catch (error) {
      console.error("Rating failed", error);
      const msg = error.response?.data?.message || "";
      // If already rated, silently mark as rated instead of showing error
      if (msg.toLowerCase().includes("already rated")) {
        if (selectedProject.individualMember) {
          const key = `${selectedProject.project_id}-${selectedProject.individualMember.student_id}`;
          setRatedMembers((prev) => ({ ...prev, [key]: true }));
        } else {
          setProjects((prev) =>
            prev.map((proj) =>
              proj.project_id === selectedProject.project_id
                ? { ...proj, alreadyRated: true }
                : proj
            )
          );
        }
        setShowRating(false);
        setRating(0);
        setFeedback("");
      } else {
        toast.error(msg || "Failed to submit rating. Try again!");
      }
    }
  };

  const confirmCancelProject = (project) => {
    setProjectToCancel(project);
    setShowCancelModal(true);
  };

  const handleCancelProject = async () => {
    try {
      const res = await axios.put(
        apiUrl(`/api/project/cancel/${projectToCancel.project_id}`),
        {},
        { withCredentials: true }
      );

      toast.success(res.data.message);

      setProjects((prev) =>
        prev.map((p) =>
          p.project_id === projectToCancel.project_id
            ? { ...p, status: "cancelled" }
            : p
        )
      );

      setShowCancelModal(false);
      setProjectToCancel(null);
    } catch (err) {
      console.error("Cancel project failed", err);
      toast.error(
        err.response?.data?.message ||
          "Failed to cancel the project. Try again!"
      );
    }
  };

  /* ================= REASSIGN PROJECT (After Grace Period) ================= */
  const handleReassignProject = async (projectId) => {
    try {
      // Set project status back to "open" to accept new bids
      const res = await axios.put(
        apiUrl(`/api/project/reassign/${projectId}`),
        {},
        { withCredentials: true }
      );

      toast.success("Project reopened for reassignment!");

      setProjects((prev) =>
        prev.map((p) =>
          p.project_id === projectId
            ? { ...p, status: "open", assignee_id: null, student_name: null }
            : p
        )
      );
    } catch (err) {
      console.error("Reassign project failed", err);
      // If endpoint doesn't exist yet, show what needs to be done
      if (err.response?.status === 404) {
        toast.error("Reassign endpoint coming soon. Please check backend.");
      } else {
        toast.error("Failed to reassign project. Try again!");
      }
    }
  };

  /* ================= CANCEL PROJECT (After Grace Period) ================= */
  const handleCancelProjectAfterGrace = async (projectId) => {
    try {
      const res = await axios.put(
        apiUrl(`/api/project/${projectId}/cancel-after-grace`),
        {},
        { withCredentials: true }
      );

      toast.success("Project cancelled!");

      setProjects((prev) =>
        prev.filter((p) => p.project_id !== projectId)
      );
    } catch (err) {
      console.error("Cancel after grace failed", err);
      toast.error("Failed to cancel project. Try again!");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl">
        Loading projects...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <ClientHeader />
      <Toaster position="top-right" reverseOrder={false} />

      <div className="px-6 pt-32 pb-12">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto mb-12"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-extrabold text-blue-700">My Projects</h1>
              <p className="text-gray-500 mt-2 text-lg">
                Projects posted and managed by you
              </p>
            </div>
            {/* Subscription Badge */}
            {clientSubscription?.hasSubscription && (
              <div className={`px-4 py-2 rounded-full flex items-center gap-2 text-white text-sm font-semibold ${
                clientSubscription.subscriptionPlan === "Premium" 
                  ? "bg-gradient-to-r from-yellow-500 to-orange-500" 
                  : clientSubscription.subscriptionPlan === "Basic"
                  ? "bg-gradient-to-r from-blue-500 to-blue-600"
                  : "bg-gray-400"
              }`}>
                {(clientSubscription.subscriptionPlan === "Premium" || clientSubscription.subscriptionPlan === "Basic") && (
                  <Crown size={16} />
                )}
                {clientSubscription.subscriptionPlan.toUpperCase()} PLAN
              </div>
            )}
          </div>
        </motion.div>

        {/* ACTIVE PROJECTS */}
        <section className="max-w-7xl mx-auto mb-16">
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-6">
            <Clock className="text-blue-600" /> Active Projects
          </h2>

          {activeProjects.length === 0 ? (
            <p className="text-gray-500">No active projects.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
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
                  className="cursor-pointer bg-white rounded-3xl shadow-xl border border-gray-200 p-6 relative"
                >
                  {/* GRACE PERIOD / LATE BADGE */}
                  {isProjectLate(project.deadline) && (
                    <div className="absolute top-4 right-4">
                      <div className={`px-4 py-2 rounded-full font-semibold text-white text-xs flex items-center gap-1 ${
                        isGraceExpired(project.deadline) ? "bg-red-600" : "bg-orange-500"
                      }`}>
                        {isGraceExpired(project.deadline) ? "⏹ LATE" : "⏰ Grace Period"}
                      </div>
                    </div>
                  )}

                  {project.project_type === "team" && !isProjectLate(project.deadline) && (
                    <div className="absolute top-4 right-4 px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-semibold rounded-full flex items-center gap-1">
                      👥 Team
                    </div>
                  )}
                  
                  <ClipboardList className="w-10 h-10 text-blue-600" />
                  <h3 className="mt-4 text-xl font-semibold">{project.title}</h3>

                  <p className="text-gray-600 mt-2 flex items-center gap-2">
                    <User size={16} /> 
                    {project.project_type === "team" 
                      ? (project.status === "open"
                          ? "Student: Not Assigned"
                          : `Leader: ${project.team_leader_name || "Not Assigned"}`)
                      : `Student: ${project.student_name || "Not Assigned"}`
                    }
                  </p>

                  {project.project_type === "team" && project.status !== "open" && project.team_members && project.team_members.length > 0 && (() => {
                    const nonLeaderMembers = project.team_members.filter(m => m && !m.is_leader);
                    return nonLeaderMembers.length > 0 ? (
                      <p className="text-gray-600 mt-1 text-sm">
                        Members: {nonLeaderMembers.map(m => m.name || "Unknown").join(", ")}
                      </p>
                    ) : null;
                  })()}

                  <span className="inline-block mt-4 px-4 py-1 text-sm rounded-full bg-blue-100 text-blue-700">
                    {project.status.replace("_", " ").toUpperCase()}
                  </span>

                  {/* GRACE PERIOD BADGE */}
                  {project.status !== "open" && project.deadline && (
                    <>
                      {isProjectLate(project.deadline) && !isGraceExpired(project.deadline) && (
                        <div className="mt-3 p-3 bg-orange-50 border border-orange-300 rounded-lg text-xs text-orange-700 font-semibold">
                          <div className="flex items-center gap-2 mb-1">
                            <AlertCircle size={14} />
                            ⏰ Grace Period Active
                          </div>
                          <div className="text-xs text-orange-600">
                            Payment will be reduced to ₹{getReducedBidAmount(project.bid_amount || 0)} (75%)
                          </div>
                          <div className="text-xs text-orange-600 mt-1">
                            Grace period: {getDaysRemainingInGrace(project.deadline)} days left
                          </div>
                        </div>
                      )}
                      {isGraceExpired(project.deadline) && (
                        <div className="mt-3 p-3 bg-red-50 border border-red-300 rounded-lg text-xs text-red-700 font-semibold">
                          <div className="flex items-center gap-2 mb-1">
                            <AlertCircle size={14} />
                            ❌ Project Overdue - Grace Period Expired
                          </div>
                          <div className="text-xs text-red-600">
                            Payment will be reduced to ₹{getReducedBidAmount(project.bid_amount || 0)} (75%)
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* BUTTONS */}
                  <div className="mt-4 flex gap-2 flex-wrap">
                    {/* CANCEL BUTTON (open projects) */}
                    {project.status === "open" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmCancelProject(project);
                        }}
                        className="px-3 py-1 text-xs rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium"
                      >
                        Cancel
                      </button>
                    )}

                    {/* VIEW PROGRESS BUTTON - Premium Only Feature */}
                    {/* ✅ Premium clients can track project progress */}
                    {/* ❌ Basic clients cannot view progress (upgrade prompt shown instead) */}
                    {clientSubscription?.subscriptionPlan === "Premium" && 
                    (project.status === "assigned" || project.status === "in_progress") && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/StudentProgress/${project.project_id}`);
                        }}
                        className="px-3 py-1 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1"
                      >
                        <Eye size={12} /> Progress
                      </button>
                    )}

                    {/* UPGRADE PROMPT for Basic plan users */}
                    {clientSubscription?.subscriptionPlan === "Basic" && 
                    (project.status === "assigned" || project.status === "in_progress") && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate("/ClientProfile");
                        }}
                        className="px-3 py-1 text-xs rounded-lg bg-yellow-500 hover:bg-yellow-600 text-white font-medium flex items-center gap-1"
                        title="Upgrade to Premium to track project progress"
                      >
                        <Crown size={12} /> Upgrade
                      </button>
                    )}

                    {/* REASSIGN BUTTON (Grace Period Expired) */}
                    {project.status !== "open" && isGraceExpired(project.deadline) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReassignProject(project.project_id);
                        }}
                        className="px-3 py-1 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1"
                        title="Reopen project for new bids"
                      >
                        <RefreshCw size={12} /> Reassign
                      </button>
                    )}

                    {/* CANCEL BUTTON (Grace Period Expired) */}
                    {project.status !== "open" && isGraceExpired(project.deadline) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelProjectAfterGrace(project.project_id);
                        }}
                        className="px-3 py-1 text-xs rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium flex items-center gap-1"
                        title="Cancel the project after grace period"
                      >
                        <Trash2 size={12} /> Cancel
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* COMPLETED PROJECTS */}
        <section className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-6">
            <CheckCircle2 className="text-green-600" /> Completed Projects
          </h2>

          {completedProjects.length === 0 ? (
            <p className="text-gray-500">No completed projects.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
              {completedProjects.map((project, idx) => (
                <motion.div
                  key={project.project_id}
                  whileHover={{ scale: 1.03 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="rounded-3xl shadow border p-6 bg-green-50 border-green-200"
                >
                  <div className="flex items-start justify-between">
                    <CheckCircle2 className="w-10 h-10 text-green-600" />
                    {project.project_type === "team" && (
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-semibold rounded-full flex items-center gap-1">
                        👥 Team
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-xl font-semibold">{project.title}</h3>

                  {project.project_type === "team" ? (
                    <>
                      {/* TEAM PROJECT CARD */}
                      <p className="text-gray-600 mt-2 text-sm font-medium">
                        Team: <span className="text-yellow-600 font-bold">{project.team_name || "Unknown"}</span>
                      </p>

                      {/* EXPAND BUTTON FOR TEAM MEMBERS */}
                      <button
                        onClick={() => {
                          const isExpanding = !expandedTeamProjects[project.project_id];
                          setExpandedTeamProjects(prev => ({
                            ...prev,
                            [project.project_id]: isExpanding
                          }));
                          if (isExpanding) {
                            fetchTeamMembers(project.project_id);
                          }
                        }}
                        className="mt-3 px-4 py-2 text-sm font-semibold text-yellow-700 hover:text-yellow-800 border border-yellow-300 rounded-lg hover:bg-yellow-50 transition"
                      >
                        {expandedTeamProjects[project.project_id] ? "▼ Hide Members" : "▶ Show Members"}
                      </button>

                      {/* EXPANDED TEAM MEMBERS SECTION */}
                      {expandedTeamProjects[project.project_id] && (
                        <div className="mt-4 border-t border-green-200 pt-4">
                          {loadingMembers[project.project_id] ? (
                            <p className="text-sm text-gray-500 text-center py-2">Loading members...</p>
                          ) : (teamMembersCache[project.project_id] || []).length === 0 ? (
                            <p className="text-sm text-gray-500 text-center py-2">No members found.</p>
                          ) : (
                            <div className="space-y-3">
                              {(teamMembersCache[project.project_id] || []).map((member) => {
                                const memberKey = `${project.project_id}-${member.student_id}`;
                                const alreadyRatedMember = !!ratedMembers[memberKey];
                                return (
                                  <div key={memberKey} className="bg-white rounded-lg p-3 border border-green-100">
                                    <div className="flex items-center justify-between mb-2">
                                      <p className="text-sm font-semibold text-gray-800">
                                        {member.is_leader ? "👑 Leader:" : "👤 Member:"} {member.student_name || member.name || "Unknown"}
                                      </p>
                                      {alreadyRatedMember && (
                                        <span className="text-xs text-green-600 font-bold">✅ Rated</span>
                                      )}
                                    </div>
                                    <button
                                      disabled={alreadyRatedMember}
                                      onClick={() => {
                                        setSelectedProject({
                                          ...project,
                                          individualMember: {
                                            ...member,
                                            name: member.student_name || member.name,
                                          },
                                        });
                                        setShowRating(true);
                                      }}
                                      className={`w-full px-3 py-2 text-xs rounded-lg text-white font-medium transition ${
                                        alreadyRatedMember
                                          ? "bg-gray-400 cursor-not-allowed opacity-80"
                                          : "bg-blue-600 hover:bg-blue-700"
                                      }`}
                                    >
                                      {alreadyRatedMember ? "Rated ✅" : `⭐ Rate ${member.student_name || member.name || "Member"}`}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* INDIVIDUAL PROJECT CARD */}
                      <p className="text-gray-600 mt-2 flex items-center gap-2">
                        <User size={16} />
                        Student: <span className="font-semibold">{project.student_name || "Unknown"}</span>
                      </p>

                      <span className="inline-block mt-4 px-4 py-1 text-sm rounded-full bg-green-200 text-green-800">
                        Completed
                      </span>

                      {/* RATE BUTTON (disable after rating) */}
                      <button
                        disabled={project.alreadyRated}
                        onClick={() => {
                          setSelectedProject(project);
                          setShowRating(true);
                        }}
                        className={`mt-4 px-3 py-1 text-xs rounded-lg text-white font-medium w-full ${
                          project.alreadyRated
                            ? "bg-gray-400 cursor-not-allowed"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                      >
                        {project.alreadyRated ? "Rated ✅" : "⭐ Rate"}
                      </button>
                    </>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* RATING MODAL */}
      {showRating && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 w-96 shadow-2xl">
            <h2 className="text-2xl font-bold mb-4 text-blue-700">
              Rate {selectedProject?.individualMember 
                ? (selectedProject?.individualMember?.name || "Team Member")
                : (selectedProject?.project_type === "team" ? selectedProject?.team_name : selectedProject?.student_name)}
            </h2>

            {selectedProject?.project_type === "team" && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                {selectedProject?.individualMember ? (
                  <>
                    <p className="text-xs text-gray-700 mb-2">
                      <span className="font-semibold">👥 Team Project</span> - Rating individual member
                    </p>
                    <p className="text-xs text-gray-600">
                      Team: <span className="font-semibold">{selectedProject.team_name}</span>
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      Member: <span className="font-semibold">{selectedProject.individualMember.name || "Team Member"}</span>
                      {selectedProject.individualMember.is_leader && (
                        <span className="ml-2 bg-yellow-100 px-2 py-0.5 rounded text-yellow-700">(Leader)</span>
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-gray-700 mb-2">
                      <span className="font-semibold">👥 Team Project</span> - Rating will be applied to all team members
                    </p>
                    {selectedProject.team_leader_name && (
                      <p className="text-xs text-gray-600">Leader: <span className="font-semibold">{selectedProject.team_leader_name}</span></p>
                    )}
                    {selectedProject.team_members && selectedProject.team_members.length > 0 && (
                      <p className="text-xs text-gray-600 mt-1">Members: {selectedProject.team_members.filter(m => m && !m.is_leader).map(m => m.name).join(", ")}</p>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="flex gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  onClick={() => setRating(star)}
                  className={`cursor-pointer ${
                    star <= rating
                      ? "text-yellow-400 fill-yellow-400"
                      : "text-gray-300"
                  }`}
                />
              ))}
            </div>

            <textarea
              placeholder="Write your feedback..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="w-full border rounded-lg p-2 mb-4"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowRating(false)}
                className="px-4 py-2 rounded-lg bg-gray-300"
              >
                Cancel
              </button>

              <button
                disabled={rating === 0 || feedback.trim() === ""}
                onClick={submitRating}
                className={`px-4 py-2 rounded-lg text-white ${
                  rating === 0 || feedback.trim() === ""
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL CONFIRMATION MODAL */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-8 w-96 shadow-2xl text-center"
          >
            <h2 className="text-xl font-bold mb-4 text-red-600">
              Cancel Project
            </h2>
            <p className="mb-6">
              Are you sure you want to cancel "{projectToCancel?.title}"?
            </p>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setProjectToCancel(null);
                }}
                className="px-4 py-2 rounded-lg bg-gray-300"
              >
                No
              </button>
              <button
                onClick={handleCancelProject}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                Yes, Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}