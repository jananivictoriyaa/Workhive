import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { useParams } from "react-router-dom";
import { User, Users, ChevronRight, ClipboardList } from "lucide-react";
import StudentHeader from "./StudentHeader"; // ✅ added

export default function StudentProjectTasks({ projectId: propProjectId }) {
  const { projectId: paramProjectId } = useParams();
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  // 🔑 Active project
  const activeProjectId = propProjectId || paramProjectId || selectedProjectId;

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [taskName, setTaskName] = useState("");
  const [loadingProject, setLoadingProject] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [myProjects, setMyProjects] = useState([]);

  // 🔑 ROLE
  const [role, setRole] = useState("student");
  
  // 🔑 PROJECT TYPE FILTER
  const [projectTypeFilter, setProjectTypeFilter] = useState("individual"); // "individual" or "team"
  
  // 🔑 TEAM MANAGEMENT
  const [currentStudentId, setCurrentStudentId] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [isTeamLeader, setIsTeamLeader] = useState(false);
  const [selectedMemberForTask, setSelectedMemberForTask] = useState(""); // For new task assignment


  /* Load project when activeProjectId changes (and currentStudentId is available) */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (activeProjectId) {
      setTasks([]); // 🔹 Clear tasks immediately when project changes
      setProject(null); // 🔹 Clear project immediately when project changes
      console.log("📦 Project changed. currentStudentId:", currentStudentId, "activeProjectId:", activeProjectId);
      fetchProject();
      fetchTasks();
    } else {
      fetchMyProjects();
    }
  }, [activeProjectId, currentStudentId]); // 🔑 Added currentStudentId dependency

  /* Log team members and leader status whenever they change */
  useEffect(() => {
    if (teamMembers.length > 0) {
      console.log("👥 Team members updated:", teamMembers);
      console.log("👑 Is team leader?", isTeamLeader);
    }
  }, [teamMembers, isTeamLeader]);

  /* Ensure currentStudentId is set on component mount */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        console.log("🔄 Fetching current auth info...");
        const res = await axios.get(apiUrl("/api/auth/me"), { withCredentials: true });
        console.log("👤 User authenticated - Auth response:", res.data);
        setRole(res.data.role || "student");
        // student_id can be nested in user object or at top level
        const studentId = res.data.user?.student_id || res.data.student_id || res.data.id;
        console.log("📍 Current authenticated student ID:", studentId);
        setCurrentStudentId(studentId);
      } catch (err) {
        console.error("❌ Initial auth error:", err.message);
        setRole("student");
      }
    };
    initializeAuth();
  }, []);

  /* ---------------- FETCH MY PROJECTS ---------------- */
  const fetchMyProjects = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/project/student/my-projects"),
        { withCredentials: true }
      );
      setMyProjects(res.data);
    } catch (err) {
      console.error("Failed to fetch projects", err);
    }
  };

  /* ---------------- FETCH PROJECT & TEAM INFO (IF TEAM) ---------------- */
  const fetchProject = async () => {
    setLoadingProject(true);
    try {
      // Get current student ID to ensure it's available
      let studentId = currentStudentId;
      if (!studentId) {
        console.log("⚠️  currentStudentId not set, fetching from auth...");
        try {
          const authRes = await axios.get(apiUrl("/api/auth/me"), { withCredentials: true });
          console.log("✅ Auth response:", authRes.data);
          // student_id can be nested in user object or at top level
          studentId = authRes.data.user?.student_id || authRes.data.student_id || authRes.data.id;
          // Update the state so it's available for render and permission checks
          setCurrentStudentId(studentId);
          console.log("✅ Got student ID from auth:", studentId);
        } catch (authErr) {
          console.error("❌ Auth fetch failed:", authErr.message);
          throw authErr;
        }
      } else {
        console.log("✅ Using existing currentStudentId:", studentId);
      }

      const res = await axios.get(
        apiUrl(`/api/project/student/${activeProjectId}`),
        { withCredentials: true }
      );
      setProject(res.data);
      console.log("📋 Project loaded:", { project_id: res.data.project_id, project_type: res.data.project_type });
      
      // If team project, fetch team info
      if (res.data.project_type === "team") {
        try {
          const teamInfoRes = await axios.get(
            apiUrl(`/api/project/student/team-info/${activeProjectId}`),
            { withCredentials: true }
          );
          
          console.log("👥 Team info received:", teamInfoRes.data);
          
          if (teamInfoRes.data.team_id) {
            // Fetch team members - this will set isTeamLeader based on is_leader field
            await fetchTeamMembers(teamInfoRes.data.team_id, studentId);
          } else {
            // Fallback: Try to fetch team members by project ID
            console.log("⚠️  team_id is null, trying project-based endpoint...");
            try {
              const projectMembersRes = await axios.get(
                apiUrl(`/api/project/student/team-members/${activeProjectId}`),
                { withCredentials: true }
              );
              console.log("✅ Team members fetched via project endpoint:", projectMembersRes.data);
              setTeamMembers(projectMembersRes.data);
              
              // Check if current student is a leader
              const currentMember = projectMembersRes.data.find(m => m.student_id === studentId);
              const isLeader = currentMember && currentMember.is_leader;
              console.log("👑 Is team leader?", isLeader, "Current member:", currentMember);
              setIsTeamLeader(isLeader);
            } catch (fallbackErr) {
              console.error("❌ Fallback endpoint also failed:", fallbackErr.message);
            }
          }
        } catch (err) {
          console.error("❌ Failed to fetch team info:", err.response?.data || err.message);
          toast.error("Could not load team information");
        }
      }
    } catch (err) {
      console.error("❌ fetchProject error:", err.message);
      toast.error("Failed to load project");
      setProject(null);
    } finally {
      setLoadingProject(false);
    }
  };

  /* ---------------- FETCH TEAM MEMBERS & CHECK LEADER STATUS ---------------- */
  const fetchTeamMembers = async (teamId, studentIdToCheck) => {
    try {
      console.log("👥 Fetching team members for:", teamId, "Checking if student is leader. Student ID:", studentIdToCheck);
      const res = await axios.get(
        apiUrl(`/api/project/team/${teamId}/members`),
        { withCredentials: true }
      );
      console.log("✅ Team members fetched:", res.data);
      console.log("📋 Team members details:", res.data.map(m => ({ 
        name: m.student_name, 
        id: m.student_id, 
        team_member_id: m.team_member_id,
        is_leader: m.is_leader 
      })));
      setTeamMembers(res.data);
      
      // Find if current student is a leader
      const currentMember = res.data.find(m => m.student_id === studentIdToCheck);
      const isLeader = currentMember && currentMember.is_leader;
      
      console.log("👑 Leader check result:", { 
        checking_for_id: studentIdToCheck, 
        found_member: currentMember ? `${currentMember.student_name} (${currentMember.student_id}) - is_leader: ${currentMember.is_leader}` : "NOT FOUND",
        is_leader: isLeader,
        all_members: res.data.map(m => `${m.student_name}(${m.student_id}):${m.is_leader ? 'LEADER' : 'member'}`)
      });
      setIsTeamLeader(isLeader);
    } catch (err) {
      console.error("❌ Failed to fetch team members:", err.response?.data || err.message);
      toast.error("Failed to load team members");
    }
  };

  /* ---------------- FETCH TASKS ---------------- */
  const fetchTasks = async () => {
    setLoadingTasks(true);
    try {
      const res = await axios.get(
        apiUrl(`/api/task/${activeProjectId}`),
        { withCredentials: true }
      );
      
      console.log("📋 Raw tasks from backend:", res.data);
      
      // Normalize tasks: convert TeamTask to Task-like format
      const normalizedTasks = res.data.map(task => {
        if (task.task_assigned_status) {
          // This is a TeamTask - normalize it to Task format
          const normalized = {
            ...task,
            status: task.task_assigned_status,
            assigned_to: task.team_member_id // Always map team_member_id to assigned_to
          };
          console.log(`🔄 Normalized TeamTask TT${task.task_id}:`, {
            "task_id": normalized.task_id,
            "task_name": normalized.task_name,
            "assigned_to": normalized.assigned_to,
            "team_member_id": task.team_member_id,
            "assigned_by": normalized.assigned_by,
            "status": normalized.status
          });
          return normalized;
        }
        // Already a normal Task - ensure it has assigned_to field (for consistency)
        return {
          ...task,
          assigned_to: task.assigned_to || task.student_id
        };
      });
      
      console.log("✅ All normalized tasks summary:");
      normalizedTasks.forEach(t => {
        console.log(`  ${t.task_id}: "${t.task_name}" → assigned_to: ${t.assigned_to || "N/A"}, status: ${t.status}`);
      });
      setTasks(normalizedTasks);
    } catch {
      toast.error("Failed to load tasks");
      setTasks([]);
    } finally {
      setLoadingTasks(false);
    }
  };

  /* ---------------- ADD TASK (WITH ASSIGNMENT FOR TEAM PROJECTS) ---------------- */
  const addTask = async () => {
    if (!taskName.trim()) return toast.error("Task name required");

    // For team projects, must assign to a member
    if (project?.project_type === "team" && !selectedMemberForTask) {
      return toast.error("Please assign this task to a team member");
    }

    try {
      const taskData = {
        project_id: activeProjectId,
        task_name: taskName,
      };

      // For team projects, include assigned_to field
      if (project?.project_type === "team") {
        taskData.assigned_to = selectedMemberForTask;
        console.log("📝 Creating team task:", taskData);
      } else {
        console.log("📝 Creating individual task:", taskData);
      }

      const res = await axios.post(
        apiUrl("/api/task/add"),
        taskData,
        { withCredentials: true }
      );
      
      console.log("✅ Task created:", res.data);
      toast.success("Task added");
      setTaskName("");
      setSelectedMemberForTask("");
      fetchTasks();
    } catch (err) {
      console.error("❌ Task creation error:", err.response?.data);
      toast.error(err.response?.data?.message || "Failed to add task");
    }
  };

  /* ---------------- UPDATE TASK STATUS (WITH PERMISSION CHECK) ---------------- */
  const updateStatus = async (taskId, status) => {
    try {
      // Check if user has permission to update this task
      const task = tasks.find(t => t.task_id === taskId);
      
      if (!task) {
        console.error("❌ Task not found in local state:", taskId);
        toast.error("Task not found");
        return;
      }

      // Get the correct status field name based on project type
      const currentTaskStatus = project?.project_type === "team" ? task.task_assigned_status : task.status;
      
      // Get assigned member info for team projects
      let currentStudentTeamMemberId = null;
      if (project?.project_type === "team") {
        const currentMember = teamMembers.find(m => m.student_id === currentStudentId);
        if (currentMember) {
          currentStudentTeamMemberId = currentMember.team_member_id;
        }
      }

      console.log("🔄 Attempting to update task:", {
        taskId,
        newStatus: status,
        currentTaskStatus,
        currentStudentId,
        currentStudentTeamMemberId,
        isTeamLeader,
        projectType: project?.project_type,
        taskAssignedTo: project?.project_type === "team" ? task.team_member_id : task.student_id
      });

      // Don't update if status is the same
      if (currentTaskStatus === status) {
        console.log("⏭️  Task already in this status, skipping update");
        return;
      }

      // ✅ Permission check - Assigned member or team leader can update
      const isAssigned = project?.project_type === "team" 
        ? task.team_member_id === currentStudentTeamMemberId
        : task.student_id === currentStudentId;

      if (!isAssigned && !isTeamLeader) {
        console.error("❌ PERMISSION DENIED: Only the assigned member or team leader can update this task");
        toast.error("Only the assigned member or team leader can update this task");
        return;
      }

      console.log("✅ Permission granted. Sending to backend:", { task_id: taskId, status, isTeamLeader, isAssigned });
      const response = await axios.put(
        apiUrl("/api/task/update-status"),
        { task_id: taskId, status },
        { withCredentials: true }
      );
      
      console.log("✅ Task updated successfully:", response.data);
      toast.success("Task status updated!");
      
      // Refresh both project info (to verify leader status) and tasks
      console.log("🔄 Refreshing project and tasks after update...");
      await fetchProject();
      await fetchTasks();
    } catch (err) {
      console.error("❌ Update failed:", err.response?.data || err.message);
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  /* ---------------- PROGRESS & PROJECT COMPLETION CHECK ---------------- */
  const completed = tasks.filter((t) => t.status === "completed").length;
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;
  
  // Check if all tasks are completed
  const allTasksCompleted = tasks.length > 0 && completed === tasks.length;

  /* ---------------- SUBMIT PROJECT (MARK AS COMPLETED) ---------------- */
  const submitProject = async () => {
    try {
      if (!allTasksCompleted) {
        toast.error("All tasks must be completed first");
        return;
      }

      const confirmSubmit = window.confirm(
        `Are you sure you want to submit this ${project?.project_type} project? This will mark it as completed and set the end date to now.`
      );
      
      if (!confirmSubmit) return;

      const endDate = new Date(); // Current timestamp
      
      const response = await axios.put(
        apiUrl(`/api/project/student/complete/${activeProjectId}`),
        { end_date: endDate },
        { withCredentials: true }
      );

      console.log("✅ Project submitted successfully:", response.data);
      toast.success("Project completed and submitted!");
      
      // Wait a moment for the toast to show
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Navigate back to projects list
      setSelectedProjectId(null);
      
      // Refresh projects list to remove completed project
      await fetchMyProjects();
    } catch (err) {
      console.error("❌ Submit project error:", err.response?.data || err.message);
      toast.error(err.response?.data?.message || "Failed to submit project");
    }
  };

  /* ---------------- PROJECT LIST VIEW ---------------- */
  if (!activeProjectId) {
    // Filter by project type AND exclude completed projects
    const filtered = myProjects.filter(
      p => p.project_type === projectTypeFilter && p.status !== "completed"
    );
    
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
        <StudentHeader />
        <Toaster position="top-right" />

        <div className="p-6 pt-32 max-w-6xl mx-auto">
          {/* HEADER */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              My Projects
            </h1>
            <p className="text-gray-600">Manage your active and completed projects</p>
          </div>

          {/* TOGGLE BUTTONS */}
          <div className="flex gap-3 mb-8">
            <button
              onClick={() => setProjectTypeFilter("individual")}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                projectTypeFilter === "individual"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-blue-300"
              }`}
            >
              <User size={18} /> Individual
            </button>
            <button
              onClick={() => setProjectTypeFilter("team")}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                projectTypeFilter === "team"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-blue-300"
              }`}
            >
              <Users size={18} /> Team
            </button>
          </div>

          {filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-12"
            >
              <div className="text-6xl mb-3">📭</div>
              <p className="text-gray-500 text-lg">
                No {projectTypeFilter} projects found.
              </p>
            </motion.div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p, idx) => (
                <motion.div
                  key={p.project_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  onClick={() => setSelectedProjectId(p.project_id)}
                  className="cursor-pointer bg-white rounded-3xl shadow-xl p-6 transition-colors"
                >
                  <ClipboardList className="w-10 h-10 text-blue-600" />

                  <h3 className="mt-4 text-xl font-semibold text-gray-800">
                    {p.title}
                  </h3>

                  <p className="text-gray-600 text-sm mt-2 line-clamp-2">
                    {p.description}
                  </p>

                  <p className="text-gray-600 mt-3 flex items-center gap-2">
                    <User size={16} /> Client: {p.client_name || "Unknown"}
                  </p>

                  <div className="flex items-center text-blue-600 font-semibold mt-4 group hover:gap-2 transition-all">
                    View Progress
                    <ChevronRight size={18} className="ml-1" />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (loadingProject || !project) {
    return (
      <div className="min-h-screen bg-gray-100">
        <StudentHeader />
        <p className="text-center mt-32 text-gray-500">
          Loading project...
        </p>
      </div>
    );
  }

  /* ---------------- MAIN VIEW ---------------- */
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <StudentHeader />
      <Toaster position="top-right" />

      <div className="p-6 pt-32">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          {/* BACK BUTTON & REFRESH BUTTON */}
          <div className="mb-6 flex items-center gap-3">
            <button
              onClick={() => setSelectedProjectId(null)}
              className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-2"
            >
              ← Back to Projects
            </button>
            <button
              onClick={() => {
                console.log("🔄 Refreshing project data and team info...");
                fetchProject();
                fetchTasks();
              }}
              className="text-gray-600 hover:text-gray-800 font-semibold flex items-center gap-2 px-3 py-1 rounded-lg border border-gray-300 hover:border-gray-400"
              title="Refresh project and task data"
            >
              🔄 Refresh
            </button>
          </div>

          {/* PROJECT CARD */}
          <div className={`rounded-3xl p-8 shadow-lg mb-8 border-l-4 ${
            project?.project_type === "team"
              ? "bg-gradient-to-br from-yellow-50 to-yellow-50 border-yellow-500"
              : "bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-500"
          }`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-800">
                  {project.title}
                </h1>
                <p className="text-gray-600 mt-2">{project.description}</p>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-bold text-white whitespace-nowrap ${
                project?.project_type === "team" ? "bg-yellow-600" : "bg-blue-600"
              }`}>
                {project?.project_type === "team" ? "👥 Team Project" : "👤 Individual"}
              </span>
            </div>

            {/* PROJECT META */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-white/70 rounded-xl p-3">
                <p className="text-xs text-gray-600 font-semibold">Client</p>
                <p className="text-sm font-bold text-gray-800 mt-1">{project.client_name}</p>
              </div>
              <div className="bg-white/70 rounded-xl p-3">
                <p className="text-xs text-gray-600 font-semibold">Budget</p>
                <p className="text-sm font-bold text-gray-800 mt-1">₹{project.budget}</p>
              </div>
              <div className="bg-white/70 rounded-xl p-3">
                <p className="text-xs text-gray-600 font-semibold">Status</p>
                <p className="text-sm font-bold text-gray-800 mt-1 capitalize">{project.status}</p>
              </div>
              <div className="bg-white/70 rounded-xl p-3">
                <p className="text-xs text-gray-600 font-semibold">Progress</p>
                <p className="text-sm font-bold text-gray-800 mt-1">{progress}%</p>
              </div>
            </div>

            {/* PROGRESS BAR */}
            <div className="mt-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold text-gray-700">Tasks Progress</span>
                <span className="font-bold text-blue-600">{completed}/{tasks.length}</span>
              </div>
              <div className="bg-gray-300 h-3 rounded-full overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ${
                    project?.project_type === "team" ? "bg-purple-600" : "bg-blue-600"
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* ADD TASK */}
          {role === "student" && (project?.project_type !== "team" || isTeamLeader) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 bg-white rounded-2xl p-6 shadow border-l-4 border-green-500"
            >
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                {project?.project_type === "team" ? "👑 Assign New Task" : "➕ Add New Task"}
              </h3>
              
              <div className="flex flex-col md:flex-row gap-3">
                <input
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addTask()}
                  placeholder="Enter task name..."
                  className="flex-1 border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                
                {/* TEAM MEMBER SELECTOR - FOR TEAM PROJECTS */}
                {project?.project_type === "team" && (
                  teamMembers.length > 0 ? (
                    <select
                      value={selectedMemberForTask}
                      onChange={(e) => setSelectedMemberForTask(e.target.value)}
                      className="border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                    >
                      <option value="">Assign to...</option>
                      {teamMembers.map((member) => (
                        <option key={member.student_id} value={member.student_id}>
                          {member.student_name} {member.is_leader ? "👑" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="px-4 py-3 bg-yellow-50 border border-yellow-200 rounded-xl text-sm font-medium text-yellow-700">
                      Loading team members...
                    </div>
                  )
                )}
                
                <button
                  onClick={addTask}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors whitespace-nowrap"
                >
                  Add Task
                </button>
              </div>
            </motion.div>
          )}

          {/* INFO MESSAGE FOR TEAM MEMBERS */}
          {role === "student" && project?.project_type === "team" && !isTeamLeader && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 bg-amber-50 rounded-2xl p-6 border-l-4 border-amber-500"
            >
              <p className="text-amber-800 font-semibold flex items-center gap-2">
                <span>👑</span> Only team leaders can assign tasks
              </p>
              <p className="text-amber-700 text-sm mt-2">
                Please contact your team leader to assign new tasks for this project.
              </p>
            </motion.div>
          )}

          {/* TASK LIST */}
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-4">Tasks</h3>
            {loadingTasks ? (
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="text-center py-8 text-gray-500"
              >
                Loading tasks...
              </motion.div>
            ) : tasks.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12 bg-white rounded-2xl"
              >
                <div className="text-5xl mb-3">✅</div>
                <p className="text-gray-500 text-lg">No tasks created yet</p>
              </motion.div>
            ) : (
              <div className="space-y-4">
                {tasks.map((task, idx) => {
                  // Determine current student's team_member_id for team projects
                  let currentStudentTeamMemberId = null;
                  if (project?.project_type === "team") {
                    const currentMember = teamMembers.find(m => m.student_id === currentStudentId);
                    if (currentMember) {
                      currentStudentTeamMemberId = currentMember.team_member_id;
                    } else if (isTeamLeader) {
                      currentStudentTeamMemberId = `LEADER_${currentStudentId}`;
                    }
                  }

                  // ✅ Assigned student can update, or team leader can update any task
                  // For team projects: compare team_member_id
                  // For individual projects: compare student_id
                  const assignedToField = project?.project_type === "team" ? task.team_member_id : task.student_id;
                  const currentStudentField = project?.project_type === "team" ? currentStudentTeamMemberId : currentStudentId;
                  const isAssignedToCurrentUser = assignedToField === currentStudentField; // True only if task is assigned to current user
                  const canEdit = isAssignedToCurrentUser || (project?.project_type === "team" && isTeamLeader);
                  
                  // Get the status field (differs between Task and TeamTask models)
                  const taskStatus = project?.project_type === "team" ? task.task_assigned_status : task.status;
                  
                  // Debug logging - show for all tasks
                  console.log(`📌 Task ${idx + 1} (${task.task_id}):`, {
                    "Task name": task.task_name,
                    "Your Student ID": currentStudentId,
                    "Your Team Member ID": currentStudentTeamMemberId,
                    "Project type": project?.project_type,
                    "Task assigned to (field)": assignedToField,
                    "Comparing to": currentStudentField,
                    "Matches?": assignedToField === currentStudentField,
                    "Can Edit?": canEdit
                  });
                  
                  // Get assigned member name if team project
                  const assignedMember = project?.project_type === "team" 
                    ? teamMembers.find(m => m.team_member_id === task.team_member_id)
                    : null;
                  const isMyTask = isAssignedToCurrentUser; // Show "(You)" only if task is assigned to current user
                  
                  return (
                    <motion.div
                      key={task.task_id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`bg-white rounded-2xl p-6 shadow border-l-4 hover:shadow-lg transition-all ${
                        !canEdit ? "opacity-75" : ""
                      } ${
                        taskStatus === "completed"
                          ? "border-green-500 bg-gradient-to-r from-white to-green-50"
                          : taskStatus === "in_progress"
                          ? "border-yellow-500 bg-gradient-to-r from-white to-yellow-50"
                          : "border-gray-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        {/* CHECKBOX & TASK NAME */}
                        <div className="flex items-start gap-4 flex-1">
                          <div className={`flex-shrink-0 mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center ${
                            taskStatus === "completed"
                              ? "bg-green-500 border-green-500"
                              : "border-gray-300"
                          }`}>
                            {taskStatus === "completed" && (
                              <span className="text-white text-sm">✓</span>
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className={`font-bold text-lg ${
                                taskStatus === "completed"
                                  ? "text-gray-500 line-through"
                                  : "text-gray-800"
                              }`}>
                                {task.task_name}
                              </p>
                              {!canEdit && (
                                <span className="text-red-500 text-sm" title="You don't have permission to edit this task">
                                  🔒
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-2">
                              <p className="text-xs text-gray-500">
                                {taskStatus === "in_progress" && "🔄 In Progress"}
                                {taskStatus === "pending" && "⏳ Pending"}
                                {taskStatus === "completed" && "✅ Completed"}
                              </p>
                              {/* Show assigned member for team projects */}
                              {project?.project_type === "team" && assignedMember && (
                                <p className={`text-xs px-2 py-1 rounded-full ${
                                  isMyTask
                                    ? "bg-blue-100 text-blue-700 font-semibold"
                                    : "bg-gray-200 text-gray-700"
                                }`}>
                                  👤 {assignedMember.student_name} {isMyTask ? "(You)" : ""}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* STATUS SELECTOR */}
                        {role === "student" ? (
                          canEdit ? (
                            <select
                              value={taskStatus}
                              onChange={(e) => updateStatus(task.task_id, e.target.value)}
                              className={`px-4 py-2 rounded-lg font-semibold border-2 focus:outline-none focus:ring-2 transition-all ${
                                taskStatus === "completed"
                                  ? "border-green-500 bg-green-50 text-green-700"
                                  : taskStatus === "in_progress"
                                  ? "border-yellow-500 bg-yellow-50 text-yellow-700"
                                  : "border-gray-300 text-gray-700"
                              }`}
                            >
                              <option value="pending">⏳ Pending</option>
                              <option value="in_progress">🔄 In Progress</option>
                              <option value="completed">✅ Completed</option>
                            </select>
                          ) : (
                            <span className={`px-4 py-2 rounded-lg font-semibold text-sm ${
                              taskStatus === "completed"
                                ? "bg-green-100 text-green-700"
                                : taskStatus === "in_progress"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-gray-100 text-gray-700"
                            }`}>
                              {taskStatus === "in_progress" && "🔄 In Progress"}
                              {taskStatus === "pending" && "⏳ Pending"}
                              {taskStatus === "completed" && "✅ Completed"}
                            </span>
                          )
                        ) : (
                          <span className={`px-4 py-2 rounded-lg font-semibold text-sm ${
                            taskStatus === "completed"
                              ? "bg-green-100 text-green-700"
                              : taskStatus === "in_progress"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-gray-100 text-gray-700"
                          }`}>
                            {taskStatus === "in_progress" && "🔄 In Progress"}
                            {taskStatus === "pending" && "⏳ Pending"}
                            {taskStatus === "completed" && "✅ Completed"}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SUBMIT PROJECT BUTTON */}
          {role === "student" && (project?.project_type !== "team" || isTeamLeader) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-8 flex justify-center"
            >
              <button
                onClick={submitProject}
                disabled={!allTasksCompleted}
                className={`px-8 py-4 rounded-xl font-bold text-lg transition-all flex items-center gap-2 ${
                  allTasksCompleted
                    ? "bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl cursor-pointer transform hover:scale-105"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
                title={
                  allTasksCompleted
                    ? "Submit project for completion"
                    : `${tasks.length - completed} task(s) remaining`
                }
              >
                <span>🎉</span>
                {allTasksCompleted ? "Submit Project" : `Complete All Tasks (${completed}/${tasks.length})`}
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
