import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { useParams } from "react-router-dom";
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

  /* ---------------- FETCH ROLE ---------------- */
  useEffect(() => {
    axios
      .get("http://localhost:5000/api/auth/me", { withCredentials: true })
      .then((res) => setRole(res.data.role))
      .catch(() => setRole("student"));
  }, []);

  useEffect(() => {
    if (activeProjectId) {
      fetchProject();
      fetchTasks();
    } else {
      fetchMyProjects();
    }
  }, [activeProjectId]);

  /* ---------------- FETCH MY PROJECTS ---------------- */
  const fetchMyProjects = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/project/student/my-projects",
        { withCredentials: true }
      );
      setMyProjects(res.data);
    } catch (err) {
      console.error("Failed to fetch projects", err);
    }
  };

  /* ---------------- FETCH PROJECT ---------------- */
  const fetchProject = async () => {
    setLoadingProject(true);
    try {
      const res = await axios.get(
        `http://localhost:5000/api/project/student/${activeProjectId}`,
        { withCredentials: true }
      );
      setProject(res.data);
    } catch {
      toast.error("Failed to load project");
      setProject(null);
    } finally {
      setLoadingProject(false);
    }
  };

  /* ---------------- FETCH TASKS ---------------- */
  const fetchTasks = async () => {
    setLoadingTasks(true);
    try {
      const res = await axios.get(
        `http://localhost:5000/api/task/${activeProjectId}`,
        { withCredentials: true }
      );
      setTasks(res.data);
    } catch {
      toast.error("Failed to load tasks");
      setTasks([]);
    } finally {
      setLoadingTasks(false);
    }
  };

  /* ---------------- ADD TASK ---------------- */
  const addTask = async () => {
    if (!taskName.trim()) return toast.error("Task name required");

    try {
      await axios.post(
        "http://localhost:5000/api/task/add",
        { project_id: activeProjectId, task_name: taskName },
        { withCredentials: true }
      );
      toast.success("Task added");
      setTaskName("");
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || "Add task failed");
    }
  };

  /* ---------------- UPDATE TASK STATUS ---------------- */
  const updateStatus = async (taskId, status) => {
    try {
      await axios.put(
        "http://localhost:5000/api/task/update-status",
        { task_id: taskId, status },
        { withCredentials: true }
      );
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  /* ---------------- PROGRESS ---------------- */
  const completed = tasks.filter((t) => t.status === "completed").length;
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  /* ---------------- PROJECT LIST VIEW ---------------- */
  if (!activeProjectId) {
    return (
      <div className="min-h-screen bg-gray-100">
        <StudentHeader />
        <Toaster position="top-right" />

        <div className="p-6 pt-32 max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-blue-700 mb-6">
            My Active Projects
          </h1>

          {myProjects.length === 0 ? (
            <p className="text-gray-500 text-center">
              No active projects found.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {myProjects.map((p) => (
                <motion.div
                  key={p.project_id}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => setSelectedProjectId(p.project_id)}
                  className="bg-white p-6 rounded-2xl shadow cursor-pointer hover:shadow-lg"
                >
                  <h3 className="text-xl font-bold">{p.title}</h3>
                  <p className="text-gray-600 mt-2 line-clamp-2">
                    {p.description}
                  </p>
                  <p className="mt-4 text-blue-600 font-medium">
                    View Progress →
                  </p>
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
    <div className="min-h-screen bg-gray-100">
      <StudentHeader />
      <Toaster position="top-right" />

      <div className="p-6 pt-32">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto bg-white rounded-3xl p-6 shadow"
        >
          <h1 className="text-2xl font-bold text-blue-700">
            {project.title}
          </h1>
          <p className="text-gray-600">{project.description}</p>

          {/* PROGRESS */}
          <div className="my-6">
            <div className="flex justify-between text-sm mb-1">
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="bg-gray-200 h-3 rounded-full">
              <div
                className="bg-green-600 h-3 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* ADD TASK */}
          {role === "student" && (
            <div className="flex gap-3 mb-6">
              <input
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="New task"
                className="flex-1 border rounded-xl px-4 py-2"
              />
              <button
                onClick={addTask}
                className="bg-blue-600 text-white px-4 py-2 rounded-xl"
              >
                Add
              </button>
            </div>
          )}

          {/* TASK LIST */}
          {loadingTasks ? (
            <p className="text-center text-gray-500">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="text-center text-gray-500">No tasks created</p>
          ) : (
            tasks.map((task) => (
              <div
                key={task.task_id}
                className="flex justify-between items-center border p-4 rounded-xl mb-3"
              >
                <div>
                  <p className="font-medium">{task.task_name}</p>
                  <p className="text-sm text-gray-500 capitalize">
                    Status: {task.status.replace("_", " ")}
                  </p>
                </div>

                {role === "student" ? (
                  <select
                    value={task.status}
                    onChange={(e) =>
                      updateStatus(task.task_id, e.target.value)
                    }
                    className="border rounded px-2 py-1"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                ) : (
                  <span className="text-sm font-medium text-gray-700">
                    {task.status.replace("_", " ")}
                  </span>
                )}
              </div>
            ))
          )}
        </motion.div>
      </div>
    </div>
  );
}
