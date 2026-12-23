import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { Trash2, PlusCircle, Layers } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

export default function AdminSkills() {
  const [skillName, setSkillName] = useState("");
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ---------------- FETCH SKILLS ---------------- */
  const fetchSkills = async () => {
    try {
      const res = await axios.get(apiUrl("/api/skills"));
      setSkills(res.data.skills);
    } catch (err) {
      toast.error("Failed to fetch skills");
    }
  };

  useEffect(() => {
    fetchSkills();
  }, []);

  /* ---------------- ADD SKILL ---------------- */
  const handleAddSkill = async (e) => {
    e.preventDefault();

    if (!skillName.trim()) {
      return toast.error("Skill name is required");
    }

    try {
      setLoading(true);
      await axios.post(apiUrl("/api/skills"), {
        skill_name: skillName.trim(),
      });

      toast.success("Skill added successfully");
      setSkillName("");
      fetchSkills();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add skill");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- DELETE SKILL ---------------- */
  const handleDeleteSkill = async (id) => {
    if (!window.confirm("Delete this skill?")) return;

    try {
      await axios.delete(apiUrl(`/api/skills/${id}`));
      toast.success("Skill deleted");
      fetchSkills();
    } catch (err) {
      toast.error("Failed to delete skill");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <Toaster position="top-right" />

      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-2">
          <Layers className="text-blue-600" /> Manage Skills
        </h1>

        {/* ---------- ADD SKILL ---------- */}
        <div className="bg-white p-6 rounded-2xl shadow-sm mb-8 border border-gray-100">
          <form onSubmit={handleAddSkill} className="flex gap-4">
            <input
              type="text"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="Enter new skill name..."
              className="flex-1 border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
            />
            <button
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition flex items-center gap-2 disabled:opacity-50"
            >
              <PlusCircle size={20} />
              Add Skill
            </button>
          </form>
        </div>

        {/* ---------- SKILLS TABLE ---------- */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {skills.length === 0 ? (
            <div className="text-center py-10 text-gray-500">No skills added yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-100 text-gray-600 uppercase text-sm font-semibold">
                  <tr>
                    <th className="p-4">Skill ID</th>
                    <th className="p-4">Skill Name</th>
                    <th className="p-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {skills.map((skill) => (
                    <motion.tr
                      key={skill._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-gray-50 transition"
                    >
                      <td className="p-4 font-medium text-gray-800">{skill.skill_id}</td>
                      <td className="p-4 text-gray-600">{skill.skill_name}</td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleDeleteSkill(skill._id)}
                          className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50 transition"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
