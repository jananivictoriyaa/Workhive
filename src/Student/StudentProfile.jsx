import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  GraduationCap,
  Calendar,
  Award,
  BookOpen,
  Edit2,
  Save,
  X,
  Camera,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import StudentHeader from "./StudentHeader";

export default function StudentProfile() {
  const [profile, setProfile] = useState({});
  const [education, setEducation] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [editBio, setEditBio] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [skillSearch, setSkillSearch] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  /* ---------------- FETCH DATA ---------------- */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const profileRes = await axios.get(
          "http://localhost:5000/api/student-profile/me",
          { withCredentials: true }
        );

        setProfile(profileRes.data.student || {});
        setEditBio(profileRes.data.student?.bio || "");
        setImagePreview(profileRes.data.student?.profile_image || null);
        setEducation(profileRes.data.education || []);
        setSelectedSkills(
          profileRes.data.skills
            ? profileRes.data.skills
                .map((s) => s.skill_id || s._id)
                .filter(
                  (id) =>
                    id !== null &&
                    id !== undefined &&
                    String(id) !== "NaN" &&
                    !Number.isNaN(id)
                )
            : []
        );

        const skillsRes = await axios.get(
          "http://localhost:5000/api/student-profile/skills/all",
          { withCredentials: true }
        );
        setAllSkills(skillsRes.data || []);
      } catch (err) {
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  /* ---------------- IMAGE ---------------- */
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  /* ---------------- SKILLS ---------------- */
  const toggleSkill = (skillId) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId]
    );
  };

  /* ---------------- SAVE PROFILE ---------------- */
  const saveProfile = async () => {
    try {
      setSaving(true);

      const formData = new FormData();
      formData.append("bio", editBio);
      if (imageFile) formData.append("profile_image", imageFile);

      await axios.put(
        "http://localhost:5000/api/student-profile/me",
        formData,
        { withCredentials: true }
      );

      await axios.post(
        "http://localhost:5000/api/student-profile/me/skills",
        { skill_ids: selectedSkills },
        { withCredentials: true }
      );

      toast.success("Profile updated successfully");
      setProfile((prev) => ({
        ...prev,
        bio: editBio,
        profile_image: imagePreview,
      }));
      setIsEditing(false);
    } catch (err) {
      console.error("Save Profile Error:", err.response?.data || err.message);
      toast.error(err.response?.data?.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading Profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <StudentHeader />
      <Toaster position="top-right" />

      <div className="pt-32 pb-12 px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {/* LEFT */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-lg text-center relative">
              {isEditing ? (
                <button
                  onClick={() => setIsEditing(false)}
                  className="absolute top-4 right-4 text-red-500"
                >
                  <X />
                </button>
              ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="absolute top-4 right-4 text-blue-500"
                >
                  <Edit2 />
                </button>
              )}

              <div className="relative w-32 h-32 mx-auto mb-4">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Profile"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-blue-100 rounded-full flex items-center justify-center">
                    <User size={48} />
                  </div>
                )}

                {isEditing && (
                  <label className="absolute bottom-0 right-0 bg-blue-600 p-2 rounded-full text-white cursor-pointer">
                    <Camera size={16} />
                    <input type="file" hidden onChange={handleImageChange} />
                  </label>
                )}
              </div>

              <h2 className="text-2xl font-bold">{profile.name}</h2>
              <p className="text-gray-500 flex justify-center gap-2 mt-1">
                <Mail size={16} /> {profile.email}
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-lg">
              <h3 className="font-bold flex items-center gap-2 mb-3">
                <BookOpen /> Bio
              </h3>
              {isEditing ? (
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  rows={4}
                  className="w-full border rounded-xl p-3"
                />
              ) : (
                <p className="text-gray-600">{profile.bio || "No bio added"}</p>
              )}
            </div>
          </div>

          {/* RIGHT */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white p-8 rounded-3xl shadow-lg">
              <h3 className="font-bold flex gap-2 mb-6">
                <GraduationCap /> Education
              </h3>
              {education.map((edu) => (
                <div key={edu.education_id} className="border-l-4 pl-4 mb-4">
                  <h4 className="font-semibold">{edu.college_name}</h4>
                  <p className="text-blue-600">{edu.degree}</p>
                  <p className="text-sm text-gray-500 flex gap-1">
                    <Calendar size={14} /> {edu.start_year} - {edu.end_year}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-lg">
              <h3 className="font-bold flex gap-2 mb-4">
                <Award /> Skills
              </h3>

              <div className="flex flex-wrap gap-2 mb-4">
                {selectedSkills.length > 0 ? (
                  selectedSkills.map((skillId) => {
                    const skill = allSkills.find((s) => (s.skill_id || s._id) === skillId);
                    if (!skill) return null;
                    return (
                      <span
                        key={skillId}
                        className="px-4 py-2 rounded-full bg-blue-100 text-blue-700 flex items-center gap-2"
                      >
                        {skill.skill_name}
                        {isEditing && (
                          <button
                            onClick={() => toggleSkill(skillId)}
                            className="hover:text-red-600"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </span>
                    );
                  })
                ) : (
                  <p className="text-gray-500">No skills added yet.</p>
                )}
              </div>

              {isEditing && (
                <div className="relative mb-4">
                  <input
                    type="text"
                    placeholder="Search skills..."
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {skillSearch && (
                    <div className="absolute z-10 w-full bg-white border rounded-xl shadow-lg mt-1 max-h-40 overflow-y-auto">
                      {allSkills
                        .filter(
                          (s) =>
                            s.skill_name
                              .toLowerCase()
                              .includes(skillSearch.toLowerCase()) &&
                            !selectedSkills.includes(s.skill_id || s._id)
                        )
                        .map((s) => {
                          const id = s.skill_id || s._id;
                          return (
                          <div
                            key={id}
                            onClick={() => {
                              toggleSkill(id);
                              setSkillSearch("");
                            }}
                            className="p-3 hover:bg-blue-50 cursor-pointer"
                          >
                            {s.skill_name}
                          </div>
                        )})}
                      {allSkills.filter(
                        (s) =>
                          s.skill_name
                            .toLowerCase()
                            .includes(skillSearch.toLowerCase()) &&
                          !selectedSkills.includes(s.skill_id || s._id)
                      ).length === 0 && (
                        <div className="p-3 text-gray-400 text-sm">
                          No matching skills found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {isEditing && (
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="mt-6 flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-xl"
                >
                  <Save size={16} /> {saving ? "Saving..." : "Save Changes"}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
