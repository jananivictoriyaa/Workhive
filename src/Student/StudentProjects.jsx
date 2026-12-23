import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { Briefcase, IndianRupee, User, Calendar, Filter, X, Badge, Users, Trash2, Plus, Check } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import StudentHeader from "./StudentHeader";

export default function StudentProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const [completedProjects, setCompletedProjects] = useState(0);
  const [hasPaidSubscription, setHasPaidSubscription] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState(false);
  const [studentSkills, setStudentSkills] = useState([]); // 🔹 NEW: Store student skills
  const [studentStatus, setStudentStatus] = useState(null); // Account status (active/blocked)
  const [currentStudent, setCurrentStudent] = useState(null); // Store current student info for team lead

  const [filters, setFilters] = useState({
    minBudget: "",
    maxBudget: "",
    skill: "",
    deadline: "",
    skillMatch: false, // 🔹 NEW: Skill match filter
  });

  /* ================= FETCH PROJECTS & SUBSCRIPTION STATUS ================= */
  useEffect(() => {
    fetchProjects();
    checkSubscriptionStatus();
    fetchStudentSkills(); // 🔹 NEW: Fetch student skills
  }, []);

  // 🔹 NEW: Fetch student skills
  const fetchStudentSkills = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/student-profile/me"),
        { withCredentials: true }
      );
      // Extract skill names and account status from the response
      const skills = res.data.skills?.map(s => s.skill_name) || [];
      setStudentSkills(skills);
      // Capture the student's account status and info
      setStudentStatus(res.data.student?.account_status || "active");
      setCurrentStudent(res.data.student); // Store student info
    } catch (err) {
      console.error("Failed to fetch student skills:", err);
    }
  };

  const checkSubscriptionStatus = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/subscriptions/check-access"),
        { withCredentials: true }
      );
      setSubscriptionStatus(res.data.subscription);
      setCompletedProjects(res.data.completedProjects || 0);
      setHasPaidSubscription(res.data.hasPaidSubscription || false);
    } catch (err) {
      console.error("Failed to fetch subscription status:", err);
      setSubscriptionStatus("Basic"); // Default to Basic
      setHasPaidSubscription(false); // Default to free tier
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/project/student"),
        { withCredentials: true }
      );

      const enriched = res.data.map((p) => ({
        ...p,
        showBidBox: false,
        coverLetter: "",
        bidAmount: "",
        hasBid: p.hasBid || false,  // ✅ Initialize from server
        bidType: p.project_type === "team" ? "team" : "individual", // 🔹 Set default bidType based on project_type
        teamName: "", // 🔹 NEW: team name
        teamMembers: [], // 🔹 NEW: array of team members {email, name, student_id}
        memberEmailInput: "", // 🔹 NEW: input field for adding members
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
  const handleSendBid = async (project_id, coverLetter, bidAmount, bidType, teamName, teamMembers) => {
    const project = projects.find((p) => p.project_id === project_id);
    if (!project) return;

    if (!coverLetter) return toast.error("Cover letter required");
    if (coverLetter.trim().split(/\s+/).length > 75)
      return toast.error("Max 75 words allowed");
    if (!bidAmount || bidAmount <= 0)
      return toast.error("Bid amount must be greater than zero");
    if (bidAmount > project.budget)
      return toast.error(`Bid amount cannot exceed project budget of ₹${project.budget}`);

    // Determine bid type: Team projects MUST bid as team
    const finalBidType = project.project_type === "team" ? "team" : "individual";

    // Validate team fields if bidding as team
    if (finalBidType === "team") {
      if (!teamName.trim()) return toast.error("Team name is required");
      if (teamMembers.length === 0) return toast.error("Add at least one team member");
      if (teamMembers.length > 2) return toast.error("Maximum 3 members (including you)");
    }

    // Check if student is blocked
    if (studentStatus === "blocked") {
      return toast.error("You're blocked, you can't bid on projects");
    }

    // Check if student has completed 3 projects and is on free tier
    if (completedProjects >= 3 && !hasPaidSubscription) {
      setUpgradeModal(true);
      return;
    }

    try {
      const bidData = {
        project_id,
        cover_letter: coverLetter,
        bid_amount: Number(bidAmount),
      };

      // Add team data if bidding as team
      if (finalBidType === "team") {
        bidData.team_name = teamName;
        bidData.team_members = teamMembers.map(m => ({
          email: m.email,
          name: m.name,
          student_id: m.student_id
        }));
      }

      await axios.post(
        apiUrl("/api/project/student/bid"),
        bidData,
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
                bidType: "individual",
                teamName: "",
                teamMembers: [],
                memberEmailInput: "",
              }
            : p
        )
      );
    } catch (err) {
      console.error("Bid Error:", err);
      const errorMsg = err.response?.data?.message || err.message || "Failed to send bid";
      console.error("Error response:", err.response?.data);
      toast.error(errorMsg);
    }
  };

  /* ================= ADD TEAM MEMBER ================= */
  const handleAddTeamMember = async (project_id) => {
    const project = projects.find((p) => p.project_id === project_id);
    if (!project) return;

    const memberEmail = project.memberEmailInput?.trim();
    if (!memberEmail) return toast.error("Enter member email");

    // Prevent adding yourself
    if (memberEmail === currentStudent?.email) {
      return toast.error("Cannot add yourself as a team member");
    }

    // Check if already added
    if (project.teamMembers.some(m => m.email === memberEmail)) {
      return toast.error("Member already added");
    }

    try {
      // Validate student exists by email
      const res = await axios.get(
        apiUrl(`/api/student/validate-email?email=${encodeURIComponent(memberEmail)}`),
        { withCredentials: true }
      );

      if (res.data.exists) {
        setProjects((prev) =>
          prev.map((p) =>
            p.project_id === project_id
              ? {
                  ...p,
                  teamMembers: [
                    ...p.teamMembers,
                    {
                      email: memberEmail,
                      name: res.data.name,
                      student_id: res.data.student_id,
                    }
                  ],
                  memberEmailInput: "",
                }
              : p
          )
        );
        toast.success("Member added!");
      } else {
        toast.error("Student not found");
      }
    } catch (err) {
      console.error("Error validating student:", err);
      toast.error(err.response?.data?.message || "Failed to validate student");
    }
  };

  /* ================= REMOVE TEAM MEMBER ================= */
  const handleRemoveTeamMember = (project_id, memberEmail) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.project_id === project_id
          ? {
              ...p,
              teamMembers: p.teamMembers.filter(m => m.email !== memberEmail),
            }
          : p
      )
    );
  };

  /* ================= FILTER ================= */
  const filteredProjects = projects.filter((p) => {
    // 🔹 Budget gate: Basic & Pro cannot see projects >= 10000, only Premium can
    if (subscriptionStatus !== "Premium" && p.budget >= 10000) {
      return false;
    }
    
    //if (filters.skill && !p.skills?.includes(filters.skill)) return false;
    if (filters.deadline && new Date(p.deadline) > new Date(filters.deadline))
      return false;
    if (filters.minBudget && p.budget < filters.minBudget) return false;
    if (filters.maxBudget && p.budget > filters.maxBudget) return false;
    
    // 🔹 Skill match filter - Available for Pro/Premium users
    if (filters.skillMatch && ["Pro", "Premium"].includes(subscriptionStatus)) {
      const hasMatchingSkill = p.skills?.some(projectSkill =>
        studentSkills.some(studentSkill =>
          studentSkill.toLowerCase() === projectSkill.toLowerCase()
        )
      );
      if (!hasMatchingSkill) return false;
    }
    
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
          <div className="bg-white p-4 rounded-2xl shadow mb-6">
            {/* 🔹 High Budget Lock Notice for Basic/Pro */}
            {subscriptionStatus !== "Premium" && (
              <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-xl">
                <p className="text-sm text-orange-700">
                  <strong>💎 Premium Feature:</strong> Projects with budget ≥ ₹10,000 are available only for Premium subscribers
                </p>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
                type="date"
                className="border rounded-xl p-2"
                value={filters.deadline}
                onChange={(e) =>
                  setFilters({ ...filters, deadline: e.target.value })
                }
              />
              
              {/* 🔹 Skill Match Filter - Only for Pro/Premium users */}
              {["Pro", "Premium"].includes(subscriptionStatus) ? (
                <label className="flex items-center gap-2 border rounded-xl p-2 bg-blue-50 cursor-pointer hover:bg-blue-100 transition">
                  <input
                    type="checkbox"
                    checked={filters.skillMatch}
                    onChange={(e) =>
                      setFilters({ ...filters, skillMatch: e.target.checked })
                    }
                    className="w-4 h-4"
                  />
                  <span className="text-sm font-medium flex items-center gap-1">
                    <Badge size={14} /> Match Skills
                  </span>
                </label>
              ) : (
                <button
                  disabled
                  className="flex items-center gap-2 border rounded-xl p-2 bg-gray-100 text-gray-500 cursor-not-allowed"
                  title="Skill Match filter available only for Pro/Premium subscribers"
                >
                  <Badge size={14} /> <span className="text-sm">Pro Feature</span>
                </button>
              )}
            </div>
          </div>
        )}

        {loading && <p className="text-center">Loading projects...</p>}

        {/* PROJECT CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <motion.div
              key={project.project_id}
              layout
              className="bg-white rounded-3xl shadow-xl p-6 flex flex-col justify-between transition-all duration-300"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-2xl font-semibold flex gap-2">
                    <Briefcase size={20} /> {project.title}
                  </h3>
                  <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full ${
                    project.project_type === "team"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-blue-100 text-blue-700"
                  }`}>
                    {project.project_type === "team" ? "Team" : "Individual"}
                  </span>
                </div>

                <p className="text-sm text-gray-600 mb-2">
                  {project.description}
                </p>

                <p className="text-sm mb-2">
                  <strong>Skills:</strong>{" "}
                  {project.skills?.length ? (
                    <span className="flex flex-wrap gap-2 mt-1">
                      {project.skills.map((skill) => {
                        const isMatching = studentSkills.some(
                          (s) => s.toLowerCase() === skill.toLowerCase()
                        );
                        return (
                          <span
                            key={skill}
                            className="inline-block px-2 py-1 text-xs rounded bg-gray-100 text-gray-700"
                          >
                            {skill}
                          </span>
                        );
                      })}
                    </span>
                  ) : (
                    "Not specified"
                  )}
                </p>

                <div className="flex items-center gap-2 mb-2">
                  <IndianRupee size={16} /> {project.budget}
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <Calendar size={16} />{" "}
                  {new Date(project.deadline).toLocaleDateString()}
                </div>

                <div className="flex items-center gap-2 text-sm mt-2">
                  <User size={16} /> <span className="font-semibold">{project.client_name}</span>
                </div>
              </div>

              {/* BID SECTION */}
              {project.hasBid ? (
                <button
                  disabled
                  className="mt-6 bg-gray-400 text-white py-2 rounded-full cursor-not-allowed"
                  title="You have already bid on this project"
                >
                  Bid
                </button>
              ) : (
                <button
                  onClick={() =>
                    setProjects((prev) =>
                      prev.map((p) =>
                        p.project_id === project.project_id
                          ? { ...p, showBidBox: true }
                          : { ...p, showBidBox: false } // Close all other bid boxes
                      )
                    )
                  }
                  className="mt-6 bg-blue-600 text-white py-2 rounded-full"
                >
                  Bid
                </button>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* BID MODAL OVERLAY */}
      {projects.some((p) => p.showBidBox) && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto"
          onClick={() =>
            setProjects((prev) => prev.map((p) => ({ ...p, showBidBox: false })))
          }
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl my-8"
          >
            {projects.map((project) =>
              project.showBidBox ? (
                <div key={project.project_id}>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-bold">{project.title}</h3>
                    <button
                      onClick={() =>
                        setProjects((prev) =>
                          prev.map((p) => ({ ...p, showBidBox: false }))
                        )
                      }
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X size={24} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {/* COVER LETTER */}
                    <textarea
                      className="w-full border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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

                    {/* TEAM FIELDS - Show only for Team Projects */}
                    {project.project_type === "team" && (
                      <div className="space-y-4 border-t pt-4">
                        {/* Team Name */}
                        <input
                          type="text"
                          placeholder="Team Name"
                          className="w-full border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={project.teamName}
                          onChange={(e) =>
                            setProjects((prev) =>
                              prev.map((p) =>
                                p.project_id === project.project_id
                                  ? { ...p, teamName: e.target.value }
                                  : p
                              )
                            )
                          }
                        />

                        {/* Add Member Section */}
                        <div className="flex gap-2">
                          <input
                            type="email"
                            placeholder="Member Email"
                            className="flex-1 border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={project.memberEmailInput}
                            onChange={(e) =>
                              setProjects((prev) =>
                                prev.map((p) =>
                                  p.project_id === project.project_id
                                    ? { ...p, memberEmailInput: e.target.value }
                                    : p
                                )
                              )
                            }
                          />
                          <button
                            onClick={() => handleAddTeamMember(project.project_id)}
                            className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition flex items-center gap-2"
                          >
                            <Plus size={18} /> Add
                          </button>
                        </div>

                        {/* Display Team Members */}
                        {project.teamMembers.length > 0 && (
                          <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                            <p className="font-semibold text-sm text-gray-700">
                              Team Members ({project.teamMembers.length + 1}/3)
                            </p>
                            {/* Leader */}
                            <div className="flex items-center justify-between bg-white p-3 rounded-lg">
                              <div className="flex-1">
                                <p className="text-sm font-semibold">{currentStudent?.name}</p>
                                <p className="text-xs text-gray-600">{currentStudent?.email}</p>
                              </div>
                              <span className="px-2 py-1 text-xs bg-blue-200 text-blue-700 rounded font-bold">Leader</span>
                            </div>
                            {/* Members */}
                            {project.teamMembers.map((member, idx) => (
                              <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-lg">
                                <div className="flex-1">
                                  <p className="text-sm font-semibold">{member.name}</p>
                                  <p className="text-xs text-gray-600">{member.email}</p>
                                </div>
                                <button
                                  onClick={() => handleRemoveTeamMember(project.project_id, member.email)}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                                  title="Remove member"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* BID AMOUNT */}
                    <input
                      type="number"
                      min="1"
                      placeholder="Bid Amount (₹)"
                      className={`w-full border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 ${
                        project.bidAmount && project.bidAmount > project.budget
                          ? "border-red-500 focus:ring-red-500 bg-red-50"
                          : "border-gray-300 focus:ring-blue-500"
                      }`}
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

                    {/* INLINE ERROR MESSAGE */}
                    {project.bidAmount && project.bidAmount > project.budget && (
                      <p className="text-red-600 text-sm mt-1 font-medium">
                        ❌ Bid amount cannot exceed project budget of ₹{project.budget}
                      </p>
                    )}

                    {/* SUBMIT BUTTON */}
                    <button
                      onClick={() =>
                        handleSendBid(
                          project.project_id,
                          project.coverLetter,
                          project.bidAmount,
                          project.bidType,
                          project.teamName,
                          project.teamMembers
                        )
                      }
                      disabled={project.bidAmount > project.budget}
                      className={`w-full py-3 rounded-lg font-semibold transition ${
                        project.bidAmount > project.budget
                          ? "bg-gray-400 text-gray-600 cursor-not-allowed"
                          : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                    >
                      Submit Bid
                    </button>
                  </div>
                </div>
              ) : null
            )}
          </motion.div>
        </div>
      )}

      {/* SUBSCRIPTION UPGRADE MODAL */}
      {upgradeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-8 w-96 shadow-2xl relative"
          >
            <button
              onClick={() => {
                setUpgradeModal(false);
              }}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
            >
              <X size={24} />
            </button>

            <h2 className="text-2xl font-bold mb-3 text-center text-blue-700">
              ⭐ Upgrade Required
            </h2>

            <p className="text-center text-gray-600 mb-4">
              You have completed <strong>{completedProjects}</strong> free projects! 
              To continue bidding, please upgrade your subscription plan.
            </p>

            <div className="bg-blue-50 p-4 rounded-2xl mb-6">
              <p className="text-sm text-center text-gray-700">
                <strong>Free Projects Limit:</strong> 3 projects
              </p>
              <p className="text-sm text-center text-gray-700 mt-2">
                Upgrade to <strong>Basic (₹1000)</strong>, <strong>Pro (₹2000)</strong> or <strong>Premium (₹3000)</strong> for unlimited bidding
              </p>
            </div>

            <div className="space-y-2 mb-6">
              <button
                onClick={() => {
                  setUpgradeModal(false);
                  window.location.href = "StudentProfile"; // Navigate to profile for subscription
                }}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
              >
                Go to Subscription Plans
              </button>

              <button
                onClick={() => {
                  setUpgradeModal(false);
                }}
                className="w-full bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-300 transition"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
