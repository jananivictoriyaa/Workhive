import { apiUrl } from "../config/api.js";
import { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { Users } from "lucide-react";

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await axios.get(
        apiUrl("/api/admin/students")
      );
      setStudents(res.data);
    } catch (err) {
      toast.error("Failed to fetch students");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (student_id, newStatus) => {
    try {
      await axios.put(
        apiUrl(`/api/admin/students/status/${student_id}`),
        { account_status: newStatus }
      );

      toast.success(
        newStatus === "blocked"
          ? "Student blocked"
          : "Student unblocked"
      );

      // Update UI without refetch (faster UX)
      setStudents((prev) =>
        prev.map((s) =>
          s.student_id === student_id
            ? { ...s, account_status: newStatus }
            : s
        )
      );
    } catch (err) {
      toast.error("Status update failed");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <Toaster position="top-right" />

      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-2">
          <Users className="text-blue-600" /> Manage Students
        </h1>

      {loading ? (
        <div className="text-center py-10 text-gray-500">Loading students...</div>
      ) : students.length === 0 ? (
        <div className="text-center py-10 text-gray-500">No students found</div>
      ) : (
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-100 text-gray-600 uppercase text-sm font-semibold">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">College</th>
                <th className="p-4">Degree</th>
                <th className="p-4">Graduation Year</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {students.map((student) => (
                <motion.tr
                  key={student.student_id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`hover:bg-gray-50 transition ${
                    student.account_status === "blocked" ? "bg-red-50" : ""
                  }`}
                >
                  <td className="p-4 font-medium text-gray-800">
                    {student.name}
                  </td>
                  <td className="p-4 text-gray-600">
                    {student.email}
                  </td>
                  <td className="p-4 text-gray-600">
                    {student.college_name}
                  </td>
                  <td className="p-4 text-gray-600">
                    {student.degree}
                  </td>
                  <td className="p-4 text-gray-600">
                    {student.graduation_year}
                  </td>

                  <td className="p-4 font-semibold">
                    <div className="flex gap-2 flex-wrap">
                      {student.account_status === "blocked" ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-red-100 text-red-700">
                          Blocked
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-green-100 text-green-700">
                          Active
                        </span>
                      )}
                      
                      {student.subscription_plan && student.subscription_plan !== "None" ? (
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          student.subscription_plan === "Basic"
                            ? "bg-blue-100 text-blue-700"
                            : student.subscription_plan === "Pro"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}>
                          {student.subscription_plan}
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-gray-100 text-gray-700">
                          Free
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="p-4">
                    {student.account_status === "active" ? (
                      <button
                        onClick={() =>
                          updateStatus(
                            student.student_id,
                            "blocked"
                          )
                        }
                        className="bg-red-600 text-white px-3 py-1 rounded-md text-sm hover:bg-red-700 transition"
                      >
                        Block
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          updateStatus(
                            student.student_id,
                            "active"
                          )
                        }
                        className="bg-green-600 text-white px-3 py-1 rounded-md text-sm hover:bg-green-700 transition"
                      >
                        Unblock
                      </button>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}
      </div>
    </div>
  );
}
