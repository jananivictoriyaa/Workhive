import { apiUrl } from "../config/api.js";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";

import {
  Briefcase,
  PlusCircle,
  FileText,
  Users,
  MessageSquare,
  Wallet,
  Rocket,
  User,
  TrendingUp,
  Lock
} from "lucide-react";

export default function ClientHome() {
  const navigate = useNavigate();
  const [clientName, setClientName] = useState("Client");
  const [activeProjects, setActiveProjects] = useState(0);
  const [proposals, setProposals] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [clientPlan, setClientPlan] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch client profile
        const clientRes = await fetch(apiUrl("/api/client/me"), {
          credentials: "include"
        });
        if (clientRes.ok) {
          const clientData = await clientRes.json();
          setClientName(clientData.name || "Client");
        }

        // Fetch subscription plan
        const planRes = await fetch(apiUrl("/api/subscriptions/client-access"), {
          credentials: "include"
        });
        if (planRes.ok) {
          const planData = await planRes.json();
          setClientPlan(planData.subscription);
        }

        // Fetch 
        // Fetch client projects and proposals
        const projectRes = await fetch(apiUrl("/api/project/client"), {
          credentials: "include"
        });
        if (projectRes.ok) {
          const projects = await projectRes.json();
          // Count active projects (status: open or in_progress)
          const active = projects.filter(p => p.status === "open" || p.status === "in_progress").length;
          setActiveProjects(active);
          
          // Count only PENDING proposals
          const totalProposals = projects.reduce((sum, p) => {
            const pendingBids = p.proposals?.filter(bid => bid.proposal_status === "pending")?.length || 0;
            return sum + pendingBids;
          }, 0);
          setProposals(totalProposals);
        }

        // Fetch completed projects for payment info
        const paymentRes = await fetch(apiUrl("/api/payment/client/total-spent"), {
          credentials: "include"
        });
        if (paymentRes.ok) {
          const paymentData = await paymentRes.json();
          // Only show actual paid amounts
          setTotalSpent(paymentData.total_spent || 0);
          console.log("✅ Client total spent (actual payments):", paymentData.total_spent);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

    // Auto-refresh every 30 seconds to get live proposal updates
    const refreshInterval = setInterval(() => {
      fetchDashboardData();
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">

      {/* HEADER */}
      <ClientHeader />

     

      {/* WELCOME + STATS */}
      <section className="py-14 px-6 max-w-7xl mx-auto">
        <div className="bg-white shadow-xl rounded-3xl p-8 border border-gray-200">

          <h2 className="text-3xl font-bold">
            Welcome, <span className="text-blue-600">{clientName}</span> 👋
          </h2>

          <p className="text-gray-500 mt-2 text-lg">
            Here’s your activity overview.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6">

            <motion.div whileHover={{ scale: 1.05 }} className="bg-blue-50 border border-blue-200 rounded-2xl p-6 shadow">
              <Briefcase className="w-10 h-10 text-blue-600" />
              <h3 className="mt-3 text-xl font-semibold">{loading ? "..." : activeProjects} Active Project{activeProjects !== 1 ? "s" : ""}</h3>
              <p className="text-gray-600 text-sm">Currently posted</p>
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} className="bg-green-50 border border-green-200 rounded-2xl p-6 shadow">
              <Users className="w-10 h-10 text-green-600" />
              <h3 className="mt-3 text-xl font-semibold">{loading ? "..." : proposals} Pending Proposal{proposals !== 1 ? "s" : ""}</h3>
              <p className="text-gray-600 text-sm">Awaiting your review</p>
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 shadow">
              <Wallet className="w-10 h-10 text-indigo-600" />
              <h3 className="mt-3 text-xl font-semibold">₹{loading ? "..." : totalSpent.toLocaleString()}</h3>
              <p className="text-gray-600 text-sm">Total spent</p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="py-20 px-6 max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
        {[
          {
            icon: <PlusCircle className="w-14 h-14 text-blue-600" />,
            title: "Post a Project",
            desc: "Create projects and receive student proposals.",
            link: "/Client/Project"
          },
          {
            icon: <FileText className="w-14 h-14 text-indigo-600" />,
            title: "Review Proposals",
            desc: "Compare bids, skills, and hire students.",
            link: "/ClientReviewProposal"
          },
          // Show My Projects only for non-Premium users
          clientPlan !== "Premium" && {
            icon: <Users className="w-14 h-14 text-green-600" />,
            title: "My Projects",
            desc: "Track ongoing and completed work.",
            link: "/ClientMyProjects"
          },
          {
            icon: <MessageSquare className="w-14 h-14 text-blue-600" />,
            title: "Messages",
            desc: "Chat with students in real time.",
            link: "/ClientInbox"
          },
          {
            icon: <Wallet className="w-14 h-14 text-green-600" />,
            title: "Payments",
            desc: "Secure payments and invoices.",
            link: "/ClientPayment"
          },
          {
            icon: <User className="w-14 h-14 text-orange-600" />,
            title: "My Profile",
            desc: "View and manage your profile.",
            link: "/ClientProfile"
          },
          // Premium feature
          clientPlan === "Premium" && {
            icon: <TrendingUp className="w-14 h-14 text-cyan-600" />,
            title: "Student Progress",
            desc: "Track student project progress & tasks.",
            link: "/ClientMyProjects",
            premium: true
          }
        ].filter(Boolean).map((item, idx) => (
          <motion.div
            key={idx}
            whileHover={{ scale: 1.05, y: -5 }}
            onClick={() => navigate(item.link)}
            className={`rounded-3xl bg-white shadow-xl border border-gray-200 p-6 cursor-pointer relative ${
              item.premium ? "ring-2 ring-cyan-400" : ""
            }`}
          >
            {item.premium && (
              <div className="absolute top-3 right-3 px-2 py-1 bg-cyan-500 text-white text-xs font-bold rounded-full">
                Premium
              </div>
            )}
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
