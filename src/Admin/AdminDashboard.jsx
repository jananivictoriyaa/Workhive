import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import AdminHeader from "./AdminHeader";
import Footer from "./Footer";

import {
  Users,
  FileText,
  CheckCircle,
  DollarSign,
  PlusCircle,
  MessageSquare,
  Rocket,
  Building2,
  Layers,
  CreditCard
} from "lucide-react";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [adminName, setAdminName] = useState("Admin");
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [totalProjects, setTotalProjects] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch total students
        const studentsRes = await fetch(apiUrl("/api/admin/students"), {
          credentials: "include"
        });
        if (studentsRes.ok) {
          const students = await studentsRes.json();
          setTotalStudents(students.length);
        }

        // Fetch total clients
        const clientsRes = await fetch(apiUrl("/api/admin/clients"), {
          credentials: "include"
        });
        if (clientsRes.ok) {
          const clients = await clientsRes.json();
          setTotalClients(clients.length);
        }

        // Fetch total projects
        const projectsRes = await fetch(apiUrl("/api/admin/projects"), {
          credentials: "include"
        });
        if (projectsRes.ok) {
          const projects = await projectsRes.json();
          setTotalProjects(projects.length);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Features/Quick actions (same as ClientDashboard second half)
  const features = [
    {
      icon: <PlusCircle className="w-14 h-14 text-blue-600" />,
      title: "Manage Projects",
      desc: "Approve, reject, and monitor all projects.",
      path: "/ManageProjects"
    },
    {
      icon: <Users className="w-14 h-14 text-green-600" />,
      title: "Manage Students",
      desc: "View student profiles and manage access.",
      path: "/ManageStudents"
    },
    {
      icon: <Building2 className="w-14 h-14 text-orange-600" />,
      title: "Manage Clients",
      desc: "Oversee client accounts and verify details.",
      path: "/ManageClients"
    },
    {
      icon: <CreditCard className="w-14 h-14 text-red-600" />,
      title: "Subscription Plans",
      desc: "Monitor all student subscription details.",
      path: "/AdminSubscriptionPlans"
    },
    {
      icon: <Layers className="w-14 h-14 text-pink-600" />,
      title: "Manage Skills",
      desc: "Add or remove skills listed on the platform.",
      path: "/AdminAddSkill"
    },

  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">

      {/* HEADER */}
      <AdminHeader />

      {/* WELCOME + STATS */}
      <section className="py-14 px-6 max-w-7xl mx-auto">
  <div className="bg-white shadow-xl rounded-3xl p-8 border border-gray-200">

    {/* Welcome */}
    <h2 className="text-3xl font-bold">
      Welcome, <span className="text-blue-600">{adminName}</span> 👋
    </h2>
    <p className="text-gray-500 mt-2 text-lg">
      Here’s your platform overview.
    </p>

    {/* Row 1: Total Students | Total Clients | Projects Posted */}
    <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <motion.div whileHover={{ scale: 1.05 }} className="bg-blue-50 border border-blue-200 rounded-2xl p-6 shadow">
              <Users className="w-10 h-10 text-blue-600" />
              <h3 className="mt-3 text-xl font-semibold">{loading ? "..." : totalStudents} Students</h3>
              <p className="text-gray-600 text-sm">Total registered</p>
            </motion.div>

      <motion.div whileHover={{ scale: 1.05 }} className="bg-green-50 border border-green-200 rounded-2xl p-6 shadow">
        <Building2 className="w-10 h-10 text-green-600" />
        <h3 className="mt-3 text-xl font-semibold">{loading ? "..." : totalClients} Clients</h3>
        <p className="text-gray-600 text-sm">Total accounts</p>
      </motion.div>

      <motion.div whileHover={{ scale: 1.05 }} className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 shadow">
        <FileText className="w-10 h-10 text-indigo-600" />
        <h3 className="mt-3 text-xl font-semibold">{loading ? "..." : totalProjects} Projects</h3>
        <p className="text-gray-600 text-sm">Total posted</p>
      </motion.div>
    </div>

  </div>
</section>


      {/* FEATURES GRID (same as ClientDashboard) */}
      <section className="py-20 px-6 max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
        {features.map((item, idx) => (
          <motion.div
            key={idx}
            whileHover={{ scale: 1.05, y: -5 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: idx * 0.15 }}
            className="rounded-3xl bg-white shadow-xl border border-gray-200 p-6 cursor-pointer"
            onClick={() => item.path && navigate(item.path)}
          >
            {item.icon}
            <h3 className="mt-4 text-2xl font-semibold">{item.title}</h3>
            <p className="text-gray-600 mt-3 text-lg">{item.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* FOOTER */}
      <Footer />

    </div>
  );
}
