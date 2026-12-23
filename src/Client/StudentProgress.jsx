import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { useParams } from "react-router-dom";
import {
  CheckCircle,
  Clock,
  AlertCircle,
  User,
  Mail,
  Calendar,
  Briefcase,
  RefreshCw,
  Users,
  Crown,
} from "lucide-react";
import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";

export default function StudentProgress() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clientPlan, setClientPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [teamMembers, setTeamMembers] = useState([]);
  const [teamLoading, setTeamLoading] = useState(false);

  /* =============== FETCH CLIENT PLAN =============== */
  useEffect(() => {
    const fetchClientPlan = async () => {
      try {
        const res = await axios.get(
          apiUrl("/api/subscriptions/client-access"),
          { withCredentials: true }
        );
        console.log("Subscription data:", res.data);
        setClientPlan(res.data.subscriptionPlan);
      } catch (err) {
        console.error("Failed to fetch client plan:", err);
        setClientPlan(null);
      } finally {
        setPlanLoading(false);
      }
    };
    fetchClientPlan();
  }, []);

  /* =============== LOG TASKS CHANGES =============== */
  useEffect(() => {
    console.log("Tasks updated:", tasks);
    if (tasks.length > 0) {
      console.log("First task structure:", tasks[0]);
      console.log("Task statuses in data:", tasks.map(t => t.status));
    }
    console.log("Completed:", tasks.filter((t) => t.status === "completed").length);
    console.log("In Progress:", tasks.filter((t) => t.status === "in_progress").length);
    console.log("Pending:", tasks.filter((t) => t.status === "pending").length);
  }, [tasks]);

  /* =============== FETCH PROJECT DETAILS =============== */
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const res = await axios.get(
          apiUrl(`/api/project/${projectId}`),
          { withCredentials: true }
        );
        setProject(res.data);
        console.log("Project fetched:", { type: res.data.project_type, title: res.data.title });

        // Fetch student details (for individual projects)
        if (res.data.assignee_id && res.data.project_type !== "team") {
          const studentRes = await axios.get(
            apiUrl(`/api/student/${res.data.assignee_id}`),
            { withCredentials: true }
          );
          setStudent(studentRes.data);
        }

        // Fetch team members (for team projects)
        if (res.data.project_type === "team") {
          await fetchTeamMembers();
        }
      } catch (err) {
        console.error("Failed to load project:", err);
        toast.error("Failed to load project");
      }
    };

    if (projectId) {
      fetchProject();
    }
  }, [projectId]);

  /* =============== FETCH TEAM MEMBERS =============== */
  const fetchTeamMembers = async () => {
    try {
      setTeamLoading(true);
      const res = await axios.get(
        apiUrl(`/api/project/team/members/${projectId}`),
        { withCredentials: true }
      );
      console.log("Team members fetched:", res.data);
      setTeamMembers(res.data);
    } catch (err) {
      console.error("Failed to fetch team members:", err);
      setTeamMembers([]);
    } finally {
      setTeamLoading(false);
    }
  };

  /* =============== FETCH TASKS =============== */
  const fetchTasks = async () => {
    try {
      setRefreshing(true);
      const res = await axios.get(
        apiUrl(`/api/task/${projectId}`),
        { withCredentials: true }
      );
      console.log("Raw response from API:", res.data);
      
      // Normalize tasks: convert TeamTask to Task-like format
      const normalizedTasks = res.data.map(task => {
        if (task.task_assigned_status) {
          // This is a TeamTask - normalize it to Task format
          return {
            ...task,
            status: task.task_assigned_status,
            assigned_to: task.team_member_id,
            assigned_by: task.assigned_by,
          };
        }
        // Already a normal Task
        return {
          ...task,
          assigned_to: task.assigned_to || task.student_id
        };
      });
      
      setTasks(normalizedTasks);
      setLoading(false);
      toast.success("Tasks refreshed!", { duration: 2 });
    } catch (err) {
      console.error("Failed to load tasks:", err);
      toast.error("Failed to load tasks");
      setLoading(false);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchTasks();

      // Set up auto-refresh every 30 seconds to get latest task status
      const refreshInterval = setInterval(() => {
        fetchTasks();
      }, 30000);

      return () => clearInterval(refreshInterval);
    }
  }, [projectId]);

  /* =============== CALCULATE PROGRESS =============== */
  const calculateProgress = () => {
    if (tasks.length === 0) return 0;
    const completed = tasks.filter((t) => t.status === "completed").length;
    return Math.round((completed / tasks.length) * 100);
  };

  /* =============== GET TASK STATUS COLOR =============== */
  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-700";
      case "in_progress":
        return "bg-blue-100 text-blue-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed":
        return <CheckCircle size={16} />;
      case "in_progress":
        return <Clock size={16} />;
      default:
        return <AlertCircle size={16} />;
    }
  };

  /* =============== GET TEAM MEMBER NAME =============== */
  const getTeamMemberName = (memberId) => {
    const member = teamMembers.find(m => m.team_member_id === memberId || m.student_id === memberId);
    return member ? member.student_name : "Unassigned";
  };

  /* =============== GET TEAM MEMBER INFO =============== */
  const getTeamMemberInfo = (memberId) => {
    const member = teamMembers.find(m => m.team_member_id === memberId || m.student_id === memberId);
    return member || null;
  };

  if (loading || planLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading project progress...
      </div>
    );
  }

  // Only show for Premium clients
  if (clientPlan !== "Premium") {
    return (
      <div className="min-h-screen bg-gray-50">
        <ClientHeader />
        <div className="pt-32 pb-16 max-w-7xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-xl border p-8"
          >
            <AlertCircle size={48} className="mx-auto text-orange-500 mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              Premium Feature Only
            </h2>
            <p className="text-gray-600">
              Upgrade to Premium plan to view student progress tracking.
            </p>
          </motion.div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ClientHeader />
      <Toaster position="top-right" />

      <div className="pt-32 pb-16 max-w-7xl mx-auto px-6 space-y-8">
        {/* ---------- PROJECT & STUDENT/TEAM INFO ---------- */}
        {project && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-xl border p-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Project Info */}
              <div>
                <h2 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Briefcase className="text-blue-600" /> 
                  {project.title}
                  {project.project_type === "team" && (
                    <span className="text-sm px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full font-semibold">
                      Team Project
                    </span>
                  )}
                </h2>
                <p className="text-gray-600 mb-4">{project.description}</p>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-700">
                    <span className="font-semibold">Budget:</span> ₹
                    {project.budget?.toLocaleString()}
                  </p>
                  <p className="text-gray-700">
                    <span className="font-semibold">Status:</span>{" "}
                    <span className="capitalize px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs font-semibold">
                      {project.status}
                    </span>
                  </p>
                  <p className="text-gray-700">
                    <span className="font-semibold">Deadline:</span>{" "}
                    {new Date(project.deadline).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Student Info (Individual Projects) */}
              {student && project.project_type !== "team" && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-4">
                    Assigned Student
                  </h3>
                  <div className="space-y-3">
                    <p className="flex items-center gap-2 text-gray-700">
                      <User size={18} className="text-blue-600" />
                      <span className="font-semibold">{student.name}</span>
                    </p>
                    <p className="flex items-center gap-2 text-gray-600">
                      <Mail size={18} className="text-blue-600" />
                      {student.email}
                    </p>
                    <p className="flex items-center gap-2 text-gray-600">
                      <Calendar size={18} className="text-blue-600" />
                      {student.specialization || "N/A"}
                    </p>
                  </div>
                </div>
              )}

              {/* Team Members (Team Projects) */}
              {project.project_type === "team" && (
                <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl p-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Users size={20} className="text-yellow-600" />
                    Team Members ({teamMembers.length})
                  </h3>
                  {teamLoading ? (
                    <p className="text-gray-500">Loading team...</p>
                  ) : teamMembers.length > 0 ? (
                    <div className="space-y-3">
                      {teamMembers.map((member) => (
                        <div
                          key={member.team_member_id}
                          className={`flex items-center justify-between p-3 rounded-lg font-medium ${
                            member.is_leader
                              ? "bg-yellow-100 border-2 border-yellow-300"
                              : "bg-white border border-yellow-200"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {member.is_leader && (
                              <Crown size={18} className="text-yellow-600" title="Team Lead" />
                            )}
                            <span className="text-gray-800">
                              {member.student_name}
                            </span>
                          </div>
                          {member.is_leader && (
                            <span className="px-3 py-1 bg-yellow-600 text-white text-xs rounded-full font-bold">
                              Lead
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No team members assigned</p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ---------- PROGRESS BAR ---------- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl border p-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-gray-800">
              Overall Progress
            </h3>
            <button
              onClick={fetchTasks}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
            >
              <RefreshCw size={18} className={refreshing ? "animate-spin" : ""} />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-700">
                Completion Rate
              </span>
              <motion.span
                key={`progress-${calculateProgress()}`}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="text-2xl font-bold text-blue-600"
              >
                {calculateProgress()}%
              </motion.span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
              <motion.div
                key={`bar-${calculateProgress()}`}
                initial={{ width: 0 }}
                animate={{ width: `${calculateProgress()}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <motion.div
              key={`completed-${tasks.filter((t) => t.status === "completed").length}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center p-4 bg-green-50 rounded-lg"
            >
              <p className="text-2xl font-bold text-green-600">
                {tasks.filter((t) => t.status === "completed").length}
              </p>
              <p className="text-sm text-gray-600">Completed</p>
            </motion.div>
            <motion.div
              key={`in-progress-${tasks.filter((t) => t.status === "in_progress").length}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="text-center p-4 bg-blue-50 rounded-lg"
            >
              <p className="text-2xl font-bold text-blue-600">
                {tasks.filter((t) => t.status === "in_progress").length}
              </p>
              <p className="text-sm text-gray-600">In Progress</p>
            </motion.div>
            <motion.div
              key={`pending-${tasks.filter((t) => t.status === "pending").length}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="text-center p-4 bg-yellow-50 rounded-lg"
            >
              <p className="text-2xl font-bold text-yellow-600">
                {tasks.filter((t) => t.status === "pending").length}
              </p>
              <p className="text-sm text-gray-600">Pending</p>
            </motion.div>
            <motion.div
              key={`total-${tasks.length}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="text-center p-4 bg-gray-50 rounded-lg"
            >
              <p className="text-2xl font-bold text-gray-600">{tasks.length}</p>
              <p className="text-sm text-gray-600">Total Tasks</p>
            </motion.div>
          </div>
        </motion.div>

        {/* ---------- TASKS LIST ---------- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl border p-8"
        >
          <h3 className="text-2xl font-bold mb-6 text-gray-800">
            {project?.project_type === "team" ? "Team Project Tasks" : "Project Tasks"}
          </h3>

          {tasks.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No tasks yet</p>
          ) : (
            <div className="space-y-4">
              {tasks.map((task, idx) => {
                const assignedTeamMember = task.assigned_to ? getTeamMemberInfo(task.assigned_to) : null;
                return (
                  <motion.div
                    key={task.task_id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="border rounded-2xl p-4 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <span
                            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                              task.status
                            )}`}
                          >
                            {getStatusIcon(task.status)}
                            {task.status}
                          </span>
                          <p className="font-bold text-gray-800 text-lg">
                            {task.task_name}
                          </p>
                        </div>

                        {/* Team Member Assignment (for team projects) */}
                        {project?.project_type === "team" && assignedTeamMember && (
                          <p className="flex items-center gap-2 text-sm text-gray-600 mb-2 px-3 py-2 bg-yellow-50 rounded-lg">
                            <User size={14} className="text-yellow-600" />
                            <span className="font-semibold">Assigned:</span>
                            <span className="text-yellow-700 font-bold">
                              {assignedTeamMember.student_name}
                            </span>
                            {assignedTeamMember.is_leader && (
                              <Crown size={14} className="text-yellow-600" title="Team Lead" />
                            )}
                          </p>
                        )}

                        {task.task_description && (
                          <p className="text-sm text-gray-600 ml-0">
                            {task.task_description}
                          </p>
                        )}

                        {task.completion_percentage !== undefined && (
                          <div className="mt-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-600 font-semibold">
                                Progress
                              </span>
                              <span className="text-xs font-bold text-blue-600">
                                {task.completion_percentage}%
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${task.completion_percentage}%` }}
                                transition={{ duration: 0.6 }}
                                className="h-full bg-blue-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Checkbox indicator (read-only) */}
                      <div className="ml-4">
                        {task.status === "completed" ? (
                          <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                            <CheckCircle size={20} className="text-white" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-gray-300" />
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
