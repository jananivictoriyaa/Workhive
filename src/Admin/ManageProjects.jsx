import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { Briefcase, Calendar, IndianRupee, User, CheckCircle, Clock } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

export default function ManageProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await axios.get(apiUrl("/api/admin/projects"));
      setProjects(res.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch projects");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-700";
      case "in_progress": return "bg-blue-100 text-blue-700";
      case "assigned": return "bg-purple-100 text-purple-700";
      case "cancelled": return "bg-red-100 text-red-700";
      default: return "bg-yellow-100 text-yellow-700"; // open
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <Toaster position="top-right" />
      
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-2">
          <Briefcase className="text-blue-600" /> Manage Projects
        </h1>

        {loading ? (
          <div className="text-center py-10 text-gray-500">Loading projects...</div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-100 text-gray-600 uppercase text-sm font-semibold">
                  <tr>
                    <th className="p-4">Project Title</th>
                    <th className="p-4">Requester</th>
                    <th className="p-4">Assignee</th>
                    <th className="p-4">Skills</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Budget</th>
                    <th className="p-4">Bid Amt</th>
                    <th className="p-4">Deadline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {projects.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="p-6 text-center text-gray-500">
                        No projects found.
                      </td>
                    </tr>
                  ) : (
                    projects.map((project) => (
                      <motion.tr 
                        key={project.project_id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="hover:bg-gray-50 transition"
                      >
                        <td className="p-4 font-medium text-gray-800">{project.title}</td>
                        <td className="p-4 text-gray-600 flex items-center gap-2">
                           <User size={16} />
                           {project.requester_name}
                        </td>
                        <td className="p-4 text-gray-600">
                          <span className={`px-2 py-1 rounded-md text-xs font-medium ${project.assignee_name === "Not Assigned" ? "bg-gray-100 text-gray-500" : "bg-indigo-50 text-indigo-600"}`}>
                            {project.assignee_name}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {project.skills.map((skill, i) => (
                              <span key={i} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getStatusColor(project.status)}`}>
                            {project.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="p-4 text-gray-700 flex items-center gap-1">
                          <IndianRupee size={14} /> {project.budget}
                        </td>
                        <td className="p-4 text-gray-700">
                          {project.bid_amount !== "N/A" ? (
                            <div className="flex items-center gap-1"><IndianRupee size={14} /> {project.bid_amount}</div>
                          ) : "N/A"}
                        </td>
                        <td className="p-4 text-gray-500 text-sm flex items-center gap-2">
                          <Calendar size={16} />
                          {new Date(project.deadline).toLocaleDateString()}
                        </td>
                      </motion.tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}