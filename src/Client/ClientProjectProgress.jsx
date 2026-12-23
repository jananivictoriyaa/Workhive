import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  Loader2
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

/* 🔹 IMPORT HEADER & FOOTER */
import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";

export default function ClientProjectProgress() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (projectId) {
      fetchProjectDetails();
    }
  }, [projectId]);

  const fetchProjectDetails = async () => {
    try {
      // Fetch all client projects
      const projectRes = await axios.get(
        apiUrl("/api/project/client/projects-with-bids"),
        { withCredentials: true }
      );

      const foundProject = projectRes.data.find(
        (p) => p.project_id == projectId
      );

      if (foundProject) {
        setProject(foundProject);

        // Fetch tasks for project
        const tasksRes = await axios.get(
          apiUrl(`/api/task/${projectId}`),
          { withCredentials: true }
        );
        setTasks(tasksRes.data);
      } else {
        toast.error("Project not found.");
      }
    } catch (err) {
      console.error("Error fetching project:", err);
      toast.error("Failed to load project details.");
    } finally {
      setLoading(false);
    }
  };

  // Readonly status badge for tasks
  const getStatusBadge = (status) => {
    switch (status) {
      case "completed":
        return (
          <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase bg-green-100 text-green-700">
            <CheckCircle size={14} /> Completed
          </span>
        );
      case "in_progress":
        return (
          <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase bg-blue-100 text-blue-700">
            <Clock size={14} /> In Progress
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase bg-yellow-100 text-yellow-700">
            <AlertCircle size={14} /> Pending
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">github
        <ClientHeader />
        <div className="flex items-center justify-center h-[70vh] text-gray-500">
          <Loader2 className="animate-spin mr-2" /> Loading...
        </div>
        <Footer />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50">
        <ClientHeader />
        <div className="flex flex-col items-center justify-center h-[70vh] text-gray-500">
          <p className="mb-4">Project not found.</p>
          <button
            onClick={() => navigate("/ClientTaskReview")}
            className="text-blue-600 hover:underline"
          >
            Go Back
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const completedTasks = tasks.filter(
    (t) => t.status === "completed"
  ).length;
  const progress =
    tasks.length > 0
      ? Math.round((completedTasks / tasks.length) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <ClientHeader />
      <Toaster position="top-right" />
      <div className="pt-32 pb-16 px-6">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate("/ClientTaskReview")}
            className="flex items-center text-gray-600 hover:text-blue-600 transition mb-6"
            type="button"
            tabIndex={-1}
            aria-disabled="true"
            disabled
          >
            <ArrowLeft size={20} className="mr-2" /> Back to Projects
          </button>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-lg p-8 mb-8"
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <h1 className="text-3xl font-bold text-blue-700 mb-2">
                  {project.title}
                </h1>
                <p className="text-gray-600">
                  {project.description}
                </p>
              </div>
              <div className="text-right">
                <span className="block text-sm text-gray-500">
                  Budget
                </span>
                <span className="text-xl font-bold text-green-600">
                  ₹{project.budget}
                </span>
              </div>
            </div>
            {/* Progress Card */}
            <div className="my-6 bg-gray-50 p-6 rounded-2xl border border-gray-200">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold text-gray-700">Progress</span>
                <span className="font-bold text-blue-600">{progress}%</span>
              </div>
              <div className="bg-gray-200 h-3 rounded-full">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-3 text-xs text-gray-600">
                <span className="font-semibold">{completedTasks}</span> of <span className="font-semibold">{tasks.length}</span> tasks completed
              </div>
            </div>
            {/* TASKS SECTION */}
            <div className="border-t pt-6">
              <h2 className="text-2xl font-bold text-blue-700 mb-6 flex items-center gap-2">
                <FileText className="text-blue-600" /> Task Details
              </h2>
              {tasks.length === 0 ? (
                <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                  <p className="text-gray-500 font-medium">
                    No tasks created by the student yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {tasks.map((task) => (
                    <motion.div
                      key={task.task_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-between items-center border rounded-xl p-4 bg-white"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-gray-800">{task.task_name}</p>
                        <p className="text-sm text-gray-500 capitalize">
                          Status: {task.status.replace("_", " ")}
                        </p>
                      </div>
                      <div className="ml-4 flex-shrink-0">
                        {getStatusBadge(task.status)}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
