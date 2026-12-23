import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { Building2 } from "lucide-react";

export default function ManageClients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const res = await axios.get(apiUrl("/api/admin/clients"));
      setClients(res.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch clients");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (client_id, newStatus) => {
    try {
      await axios.put(
        apiUrl(`/api/admin/clients/status/${client_id}`),
        { account_status: newStatus }
      );

      toast.success(
        newStatus === "blocked" ? "Client blocked" : "Client unblocked"
      );

      setClients((prev) =>
        prev.map((c) =>
          c.client_id === client_id ? { ...c, account_status: newStatus } : c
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
          <Building2 className="text-blue-600" /> Manage Clients
        </h1>

        {loading ? (
          <div className="text-center py-10 text-gray-500">Loading clients...</div>
        ) : clients.length === 0 ? (
          <div className="text-center py-10 text-gray-500">No clients found</div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-100 text-gray-600 uppercase text-sm font-semibold">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Company</th>
                    <th className="p-4">Industry</th>
                    <th className="p-4">Projects</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {clients.map((client) => (
                    <motion.tr
                      key={client.client_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`hover:bg-gray-50 transition ${
                        client.account_status === "blocked" ? "bg-red-50" : ""
                      }`}
                    >
                      <td className="p-4 font-medium text-gray-800">
                        {client.name}
                      </td>
                      <td className="p-4 text-gray-600">{client.email}</td>
                      <td className="p-4 text-gray-600 capitalize">
                        {client.client_type.replace("_", " ")}
                      </td>
                      <td className="p-4 text-gray-600">
                        {client.client_type === "individual"
                          ? "N/A"
                          : client.company_name}
                      </td>
                      <td className="p-4 text-gray-600">
                        {client.client_type === "individual"
                          ? "N/A"
                          : client.industry_type}
                      </td>
                      <td className="p-4 text-gray-600">
                        {client.project_count > 0 ? client.project_count : "N/A"}
                      </td>
                      <td className="p-4 font-semibold">
                        {client.account_status === "blocked" ? (
                          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-red-100 text-red-700">
                            Blocked
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-green-100 text-green-700">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        {client.account_status === "active" ? (
                          <button
                            onClick={() =>
                              updateStatus(client.client_id, "blocked")
                            }
                            className="bg-red-600 text-white px-3 py-1 rounded-md text-sm hover:bg-red-700 transition"
                          >
                            Block
                          </button>
                        ) : (
                          <button
                            onClick={() =>
                              updateStatus(client.client_id, "active")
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