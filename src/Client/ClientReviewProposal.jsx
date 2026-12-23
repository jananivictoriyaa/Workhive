import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  Briefcase,
  IndianRupee,
  User,
  Mail,
  Star,
  Eye,
  X,
  GraduationCap,
  Award,
  BookOpen,
  Users
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

/* 🔹 IMPORT REUSABLE HEADER & FOOTER */
import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";

export default function ClientReviewProposals() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clientPlan, setClientPlan] = useState(null);
  const [studentRatings, setStudentRatings] = useState({});
  
  // Student Profile Modal
  const [showStudentProfile, setShowStudentProfile] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [studentBio, setStudentBio] = useState("");
  const [studentEducation, setStudentEducation] = useState([]);
  const [studentSkills, setStudentSkills] = useState([]);
  const [completedProjects, setCompletedProjects] = useState([]);
  const [studentProfileLoading, setStudentProfileLoading] = useState(false);
  
  // Team Members
  const [teamMembers, setTeamMembers] = useState([]);
  const [teamMembersData, setTeamMembersData] = useState({});
  const [teamMembersEducation, setTeamMembersEducation] = useState({});
  const [teamMembersProjects, setTeamMembersProjects] = useState({});
  const [teamMembersBio, setTeamMembersBio] = useState({});
  const [isTeamProposal, setIsTeamProposal] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [teamsCache, setTeamsCache] = useState({});

  useEffect(() => {
    fetchClientProjects();
    fetchClientPlan();
  }, []);

  /* ---------------- FETCH CLIENT SUBSCRIPTION PLAN ---------------- */
  const fetchClientPlan = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/subscriptions/client-access"),
        { withCredentials: true }
      );
      setClientPlan(res.data.subscription);
    } catch (err) {
      console.error("Failed to fetch client plan:", err);
    }
  };

  /* ---------------- FETCH STUDENT RATING ---------------- */
  const fetchStudentRating = async (studentId) => {
    if (studentRatings[studentId]) return;
    try {
      const res = await axios.get(
        apiUrl(`/api/ratings/student/${studentId}/average`),
        { withCredentials: true }
      );
      setStudentRatings((prev) => ({
        ...prev,
        [studentId]: res.data,
      }));
    } catch (err) {
      console.error("Failed to fetch rating:", err);
    }
  };

  /* ---------------- FETCH TEAM NAME BY ID ---------------- */
  const fetchTeamName = async (teamId) => {
    if (teamsCache[teamId]) return teamsCache[teamId];
    try {
      const res = await axios.get(
        apiUrl(`/api/project/team/${teamId}/info`),
        { withCredentials: true }
      );
      const name = res.data?.team_name || "Team";
      setTeamsCache((prev) => ({ ...prev, [teamId]: name }));
      return name;
    } catch (err) {
      console.error("Failed to fetch team name:", err);
      return "Team";
    }
  };

  /* ---------------- FETCH STUDENT PROFILE & COMPLETED PROJECTS ---------------- */
  const fetchStudentProfile = async (studentId) => {
    try {
      setStudentProfileLoading(true);
      
      // Fetch student profile (includes bio)
      const profileRes = await axios.get(
        apiUrl(`/api/student/${studentId}`),
        { withCredentials: true }
      ).catch(() => ({ data: { bio: "" } }));

      // Fetch student education
      const educationRes = await axios.get(
        apiUrl(`/api/student/education/${studentId}`),
        { withCredentials: true }
      ).catch(() => ({ data: [] }));

      // Fetch student skills
      const skillsRes = await axios.get(
        apiUrl(`/api/student/${studentId}/skills`),
        { withCredentials: true }
      ).catch(() => ({ data: [] }));

      // Fetch student completed projects
      const completedRes = await axios.get(
        apiUrl(`/api/project/student/${studentId}/completed`),
        { withCredentials: true }
      ).catch(() => ({ data: [] }));

      // Fetch student average rating
      const ratingRes = await axios.get(
        apiUrl(`/api/ratings/student/${studentId}/average`),
        { withCredentials: true }
      ).catch(() => ({ data: { average: 0, count: 0 } }));

      setStudentBio(profileRes.data?.bio || "No bio added");
      setStudentEducation(educationRes.data || []);
      setStudentSkills(skillsRes.data || []);
      setCompletedProjects(completedRes.data || []);
      
      // Store rating for display
      setStudentRatings((prev) => ({
        ...prev,
        [studentId]: ratingRes.data,
      }));

      setStudentProfileLoading(false);
    } catch (err) {
      console.error("Failed to fetch student profile:", err);
      setStudentProfileLoading(false);
    }
  };

  const openStudentProfile = (student) => {
    console.log("📌 Opening profile for:", student);
    console.log("📌 Team ID:", student.team_id);
    
    setSelectedStudent(student);
    setSelectedProposal(student);
    setShowStudentProfile(true);
    setIsTeamProposal(!!student.team_id);
    fetchStudentProfile(student.student_id);
    
    // Fetch team members if it's a team proposal
    if (student.team_id) {
      console.log("🎯 Team proposal detected! Fetching team members for:", student.team_id);
      fetchTeamName(student.team_id).then((name) => {
        setTeamName(name);
      });
      fetchTeamMembersFullData(student.team_id);
    } else {
      console.log("👤 Individual proposal");
      setTeamMembers([]);
      setTeamName("");
    }
  };

  /* ---------------- FETCH ALL TEAM MEMBERS WITH FULL DATA ---------------- */
  const fetchTeamMembersFullData = async (teamId) => {
    try {
      console.log("🔄 Fetching team members for team:", teamId);
      
      // Fetch team member list
      const teamRes = await axios.get(
        apiUrl(`/api/project/team/${teamId}/members`),
        { withCredentials: true }
      ).catch((err) => {
        console.error("❌ Error fetching team members:", err);
        return { data: [] };
      });

      const members = teamRes.data || [];
      console.log("✅ Team members fetched:", members);
      setTeamMembers(members);

      // Fetch complete profile data for all team members
      const membersDataMap = {};
      const educationMap = {};
      const projectsMap = {};
      const bioMap = {};

      for (const member of members) {
        try {
          // Fetch student profile (includes bio)
          const profileRes = await axios.get(
            apiUrl(`/api/student/${member.student_id}`),
            { withCredentials: true }
          ).catch(() => ({ data: { bio: "" } }));

          // Fetch skills
          const skillsRes = await axios.get(
            apiUrl(`/api/student/${member.student_id}/skills`),
            { withCredentials: true }
          ).catch(() => ({ data: [] }));

          // Fetch rating
          const ratingRes = await axios.get(
            apiUrl(`/api/ratings/student/${member.student_id}/average`),
            { withCredentials: true }
          ).catch(() => ({ data: { average: 0, count: 0 } }));

          // Fetch education
          const educationRes = await axios.get(
            apiUrl(`/api/student/education/${member.student_id}`),
            { withCredentials: true }
          ).catch(() => ({ data: [] }));

          // Fetch completed projects
          const projectsRes = await axios.get(
            apiUrl(`/api/project/student/${member.student_id}/completed`),
            { withCredentials: true }
          ).catch(() => ({ data: [] }));

          membersDataMap[member.student_id] = {
            skills: skillsRes.data || [],
            rating: ratingRes.data
          };
          educationMap[member.student_id] = educationRes.data || [];
          projectsMap[member.student_id] = projectsRes.data || [];
          bioMap[member.student_id] = profileRes.data?.bio || "No bio added";
        } catch (err) {
          console.error(`Failed to fetch data for member ${member.student_id}:`, err);
        }
      }
      setTeamMembersData(membersDataMap);
      setTeamMembersEducation(educationMap);
      setTeamMembersProjects(projectsMap);
      setTeamMembersBio(bioMap);
      console.log("✅ Team members data ready:", { members, membersDataMap, educationMap, projectsMap, bioMap });
    } catch (err) {
      console.error("Failed to fetch team members:", err);
    }
  };


  /* ---------------- FETCH PROJECTS WITH PROPOSALS ---------------- */
  const fetchClientProjects = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/project/client/projects-with-bids"),
        { withCredentials: true }
      );
      setProjects(res.data);
    } catch (err) {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  /* Extract all pending proposals from all projects */
  const getAllPendingProposals = () => {
    const pending = [];
    projects.forEach((project) => {
      if (project.proposals) {
        project.proposals.forEach((bid) => {
          if (bid.proposal_status === "pending") {
            pending.push({ ...bid, project_title: project.title, project_id: project.project_id });
          }
        });
      }
    });
    return pending;
  };

  /* ---------------- ACCEPT / REJECT PROPOSAL ---------------- */
  const updateProposalStatus = async (bid_id, status) => {
    try {
      await axios.put(
        apiUrl("/api/project/proposal/update-status"),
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

        {!loading && getAllPendingProposals().length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-xl border p-6"
          >
            {/* PENDING PROPOSALS HEADER */}
            <div className="mb-4">
              <h2 className="text-2xl font-semibold">
                Pending Proposals ({getAllPendingProposals().length})
              </h2>
            </div>

            {/* PENDING PROPOSALS LIST */}
            <div className="space-y-4">
              {getAllPendingProposals().map((bid) => (
                <div
                  key={bid.bid_id}
                  className="border rounded-2xl p-4 bg-gray-50"
                >
                  {/* STUDENT INFO WITH SUBSCRIPTION BADGE */}
                  <div className="flex flex-col md:flex-row md:justify-between gap-3 mb-3">
                    <div className="flex-1">
                      <p className="flex items-center gap-2 font-medium">
                        <User size={16} /> {bid.student_name}
                      </p>
                      {bid.team_id && bid.team_name && (
                        <p className="flex items-center gap-2 text-sm text-purple-600 font-semibold mt-1">
                          <Users size={14} /> Team: {bid.team_name}
                        </p>
                      )}
                      <p className="flex items-center gap-2 text-sm text-gray-500">
                        <Mail size={14} /> {bid.student_email}
                      </p>
                      
                      {/* AVERAGE RATING - Show for premium clients */}
                      {clientPlan === "Premium" && (
                        <p 
                          className="flex items-center gap-2 text-sm mt-2 cursor-pointer"
                          onMouseEnter={() => fetchStudentRating(bid.student_id)}
                        >
                          <Star size={14} className="text-yellow-500" />
                          <span className="font-semibold text-gray-700">
                            {studentRatings[bid.student_id]
                              ? `${studentRatings[bid.student_id].average} (${studentRatings[bid.student_id].count} reviews)`
                              : "Loading..."}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 font-semibold text-gray-700">
                      <IndianRupee size={16} /> {bid.bid_amount}
                    </div>
                  </div>

                  {/* PROJECT TITLE */}
                  <p className="text-sm text-blue-600 font-semibold mb-2">
                    Project: {bid.project_title}
                  </p>

                  {/* COVER LETTER */}
                  <p className="text-sm text-gray-600 font-semibold">
                    Cover Letter:
                  </p>
                  <p className="text-sm text-gray-700 mt-1">
                    {bid.cover_letter}
                  </p>

                  {/* STATUS */}
                  <p className="mt-2 text-sm">
                    Status:
                    <span className="ml-2 font-semibold text-yellow-600">
                      pending
                    </span>
                  </p>

                  {/* ACTION BUTTONS */}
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

                    <button
                      onClick={() => openStudentProfile(bid)}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-2"
                    >
                      <Eye size={16} /> View Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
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
              Accepted / Rejected Proposals
            </h3>

            {project.proposals.filter((bid) => bid.proposal_status !== "pending").length === 0 ? (
              <p className="text-sm text-gray-500">
                No processed proposals yet
              </p>
            ) : (
              <div className="space-y-4">
                {project.proposals
                  .filter((bid) => bid.proposal_status !== "pending")
                  .map((bid) => (
                  <div
                    key={bid.bid_id}
                    className="border rounded-2xl p-4 bg-gray-50"
                  >
                    {/* STUDENT INFO WITH SUBSCRIPTION BADGE */}
                    <div className="flex flex-col md:flex-row md:justify-between gap-3 mb-3">
                      <div className="flex-1">
                        <p className="flex items-center gap-2 font-medium">
                          <User size={16} /> {bid.student_name}
                        </p>
                        {bid.team_id && bid.team_name && (
                          <p className="flex items-center gap-2 text-sm text-purple-600 font-semibold mt-1">
                            <Users size={14} /> Team: {bid.team_name}
                          </p>
                        )}
                        <p className="flex items-center gap-2 text-sm text-gray-500">
                          <Mail size={14} /> {bid.student_email}
                        </p>
                        
                        {/* AVERAGE RATING - Show for premium clients */}
                        {clientPlan === "Premium" && (
                          <p 
                            className="flex items-center gap-2 text-sm mt-2 cursor-pointer"
                            onMouseEnter={() => fetchStudentRating(bid.student_id)}
                          >
                            <Star size={14} className="text-yellow-500" />
                            <span className="font-semibold text-gray-700">
                              {studentRatings[bid.student_id]
                                ? `${studentRatings[bid.student_id].average} (${studentRatings[bid.student_id].count} reviews)`
                                : "Loading..."}
                            </span>
                          </p>
                        )}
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

      {/* STUDENT PROFILE MODAL */}
      {showStudentProfile && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`bg-white rounded-3xl p-8 w-full max-h-[90vh] overflow-y-auto shadow-2xl relative ${
              isTeamProposal ? "max-w-5xl" : "max-w-2xl"
            }`}
          >
            {/* CLOSE BUTTON */}
            <button
              onClick={() => {
                setShowStudentProfile(false);
                setIsTeamProposal(false);
              }}
              className="absolute top-4 right-4 text-gray-500 hover:text-red-500"
            >
              <X size={24} />
            </button>

            {studentProfileLoading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading profile...</p>
              </div>
            ) : isTeamProposal && teamMembers.length > 0 ? (
              /* TEAM MEMBERS GRID VIEW */
              <div className="space-y-6">
                <div className="border-b pb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Users size={24} className="text-purple-700" />
                    <h2 className="text-2xl font-bold text-purple-700">{teamName}</h2>
                  </div>
                  <p className="text-gray-600 mt-1">All {teamMembers.length} team members</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {teamMembers.map((member, idx) => (
                    <div key={idx} className="border rounded-2xl p-5 bg-gradient-to-br from-purple-50 to-blue-50 hover:shadow-lg transition-shadow">
                      {/* Member Header */}
                      <div className="border-b pb-3 mb-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-lg font-bold text-gray-800">{member.student_name}</h3>
                            <p className="text-sm text-gray-600">{member.student_email}</p>
                          </div>
                          {member.is_leader && (
                            <span className="px-2 py-1 bg-purple-200 text-purple-800 text-xs rounded font-semibold">Lead</span>
                          )}
                        </div>
                        {teamMembersData[member.student_id]?.rating?.count > 0 && (
                          <p className="text-xs text-yellow-600 font-semibold mt-2">
                            ★ {teamMembersData[member.student_id].rating.average}/5
                          </p>
                        )}
                      </div>

                      {/* Education */}
                      <div className="mb-3">
                        <h4 className="text-sm font-bold text-blue-600 flex items-center gap-1 mb-2">
                          <GraduationCap size={14} /> Education
                        </h4>
                        {teamMembersEducation[member.student_id]?.length > 0 ? (
                          <div className="space-y-2">
                            {teamMembersEducation[member.student_id].map((edu, eduIdx) => (
                              <div key={eduIdx} className="p-2 bg-white rounded border-l-2 border-blue-400">
                                <p className="text-xs font-semibold text-gray-800">{edu.college_name}</p>
                                <p className="text-xs text-gray-600">{edu.degree}</p>
                                <p className="text-xs text-gray-500">{edu.start_year} - {edu.end_year}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500">No education details</p>
                        )}
                      </div>

                      {/* BIO */}
                      <div className="mb-3">
                        <h4 className="text-sm font-bold text-blue-600 flex items-center gap-1 mb-2">
                          <BookOpen size={14} /> BIO
                        </h4>
                        <p className="text-xs text-gray-600">{teamMembersBio[member.student_id] || "No bio added"}</p>
                      </div>

                      {/* Skills */}
                      <div className="mb-3">
                        <h4 className="text-sm font-bold text-indigo-600 flex items-center gap-1 mb-2">
                          <Award size={14} /> Skills
                        </h4>
                        {teamMembersData[member.student_id]?.skills.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {teamMembersData[member.student_id].skills.map((skill, skillIdx) => (
                              <span key={skillIdx} className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium">
                                {skill.skill_name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500">No skills added</p>
                        )}
                      </div>

                      {/* Completed Projects */}
                      <div>
                        <h4 className="text-sm font-bold text-green-600 flex items-center gap-1 mb-2">
                          <Briefcase size={14} /> Projects
                        </h4>
                        {teamMembersProjects[member.student_id]?.length > 0 ? (
                          <div className="space-y-1">
                            {teamMembersProjects[member.student_id].map((proj, projIdx) => (
                              <div key={projIdx} className="p-2 bg-green-50 rounded border-l-2 border-green-400">
                                <p className="text-xs font-semibold text-gray-800">{proj.title}</p>
                                <p className="text-xs text-gray-500 mt-1">
                                  {proj.project_type === "team" ? "👥 Team Project" : "👤 Individual Project"}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500">No completed projects</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* INDIVIDUAL STUDENT PROFILE VIEW */
              <div className="space-y-6">
                {/* HEADER */}
                <div className="border-b pb-4">
                  <h2 className="text-2xl font-bold text-gray-800">{selectedStudent.student_name}</h2>
                  <p className="text-gray-600">{selectedStudent.student_email}</p>
                  {studentRatings[selectedStudent.student_id] && studentRatings[selectedStudent.student_id].count > 0 && (
                    <p className="text-sm text-yellow-600 font-semibold mt-2">
                      ★ Rating: {studentRatings[selectedStudent.student_id].average}/5.0
                    </p>
                  )}
                </div>

                {/* EDUCATION */}
                <div>
                  <h3 className="text-lg font-bold text-blue-600 flex items-center gap-2 mb-3">
                    <GraduationCap size={18} /> Education
                  </h3>
                  {studentEducation.length > 0 ? (
                    <div className="space-y-3">
                      {studentEducation.map((edu, idx) => (
                        <div key={idx} className="p-3 bg-gray-50 rounded-lg border-l-4 border-blue-500">
                          <p className="font-semibold text-gray-800">{edu.college_name}</p>
                          <p className="text-sm text-gray-600">{edu.degree}</p>
                          <p className="text-xs text-gray-500">{edu.start_year} - {edu.end_year}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">No education details added</p>
                  )}
                </div>

                {/* BIO */}
                <div>
                  <h3 className="text-lg font-bold text-blue-600 flex items-center gap-2 mb-3">
                    <BookOpen size={18} /> BIO
                  </h3>
                  <p className="text-gray-600 text-sm">{studentBio || "No bio added"}</p>
                </div>

                {/* DOWNLOAD CV BUTTON */}
                {selectedStudent.cv_url && (
                  <div>
                    <a
                      href={selectedStudent.cv_url}
                      download
                      className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold"
                    >
                      📥 Download CV
                    </a>
                  </div>
                )}

                {/* SKILLS */}
                <div>
                  <h3 className="text-lg font-bold text-indigo-600 flex items-center gap-2 mb-3">
                    <Award size={18} /> Skills
                  </h3>
                  {studentSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {studentSkills.map((skill, idx) => (
                        <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                          {skill.skill_name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">No skills added</p>
                  )}
                </div>

                {/* COMPLETED PROJECTS */}
                <div>
                  <h3 className="text-lg font-bold text-green-600 flex items-center gap-2 mb-3">
                    <Briefcase size={18} /> Completed Projects
                  </h3>
                  {completedProjects.length > 0 ? (
                    <div className="space-y-2">
                      {completedProjects.map((proj, idx) => (
                        <div key={idx} className="p-3 bg-green-50 rounded-lg border-l-4 border-green-500">
                          <p className="font-semibold text-gray-800">{proj.title}</p>
                          <p className="text-xs text-gray-600 mt-1">
                            {proj.project_type === "team" ? "👥 Team Project" : "👤 Individual Project"}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">No completed projects</p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}

      <Footer />
    </div>
  );
}
