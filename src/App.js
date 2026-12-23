
import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import StudentSignup from "./Student/StudentSignup.jsx";
import ClientSignup from "./Client/ClientSignup.jsx";
import ClientHome from "./Client/ClientHome.jsx";
import StudentHome from "./Student/StudentHome.jsx";
import StudentProfile from "./Student/StudentProfile.jsx";
import Login from "./Student/Login.jsx";
import Admin from "./Admin/AdminHeader.jsx";
import Project from "./Client/ClientProjects.jsx";
import StudentProjects from "./Student/StudentProjects.jsx";
import StudentHeader from "./Student/StudentHeader.jsx";
import ClientReviewProposals from "./Client/ClientReviewProposal.jsx";
import StudentProjectTasks from "./Student/StudentProjectTasks.jsx";
import StudentMyProjects from "./Student/StudentMyProjects.jsx";  
import ChatWindow from"./Student/ChatWindow.jsx";
import Message from "./Student/Message.jsx" 
import Inbox from "./Student/Inbox.jsx"
import ClientInbox from "./Client/ClientInbox.jsx";
import ClientMessage from "./Client/ClientMessage.jsx";
import StudentInbox from "./Student/StudentInbox.jsx";
import StudentMessage from "./Student/StudentMessage.jsx";
import ClientPayment from "./Client/ClientPayment.jsx";
import ClientProfile from "./Client/ClientProfile.jsx";
import StudentProgress from "./Client/StudentProgress.jsx";
import AdminAddSkill from "./Admin/AdminAddSkill.jsx";
import AdminDashboard from "./Admin/AdminDashboard.jsx";
import ManageStudents from "./Admin/ManageStudents.jsx";
import ManageProjects from "./Admin/ManageProjects.jsx";
import ManageClients from "./Admin/ManageClients.jsx";
import ManagePayments from "./Admin/ManagePayments.jsx";
import AdminSubscriptionPlans from "./Admin/AdminSubscriptionPlans.jsx";
import StudentPayments from "./Student/StudentPayments.jsx";
import ClientMyProjects from "./Client/ClientMyProjects.jsx";
import Footer from "./Admin/Footer.jsx";
import ClientHeader from "./Client/ClientHeader.jsx";
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/Login" />} />
        <Route path="/Login" element={<Login />} />
        <Route path="/StudentSignup" element={<StudentSignup />} />
        <Route path="/ClientSignup" element={<ClientSignup />} />
        <Route path="/ClientHome" element={<ClientHome />} />
        <Route path="/Client/Project" element={<Project />} />
        <Route path="/StudentHeader" element={<StudentHeader />} />
        <Route path="/StudentHome" element={<StudentHome />} />
        <Route path="/ClientReviewProposal" element={<ClientReviewProposals/>}/>
        <Route path="/ClientMyProjects" element={<ClientMyProjects />} />
        <Route path="/StudentProfile" element={<StudentProfile />} />
        <Route path="/ClientProfile" element={<ClientProfile />} /> 
        <Route path="/StudentProgress/:projectId" element={<StudentProgress />} />
        <Route path="/StudentProjects" element={<StudentProjects />} />
        <Route path="/StudentProjectTasks" element={<StudentProjectTasks />} />
        <Route path="/StudentMyProjects" element={<StudentMyProjects />} />
        <Route path="/AdminAddSkill" element={<AdminAddSkill />} />
        <Route path="/AdminDashboard" element={<AdminDashboard />} />
        <Route path="/ManageStudents" element={<ManageStudents />} />
        <Route path="/ManageProjects" element={<ManageProjects />} />
        <Route path="/ManageClients" element={<ManageClients />} />
        <Route path="/ManagePayments" element={<ManagePayments />} />
        <Route path="/AdminSubscriptionPlans" element={<AdminSubscriptionPlans />} />
        <Route path="/ClientPayment" element={<ClientPayment />} />
        <Route path="/StudentPayments" element={<StudentPayments />} />
        <Route path="/AdminHeader" element={<Admin />} />
        <Route path="/ChatWindow" element={<ChatWindow />} />
        <Route path="/ClientHeader" element={<ClientHeader />} />
        <Route path="/Footer" element={<Footer />} />
        <Route path="/Message/:projectId" element={<Message />} />
        <Route path="/Inbox" element={<Inbox />} />
        <Route path="/ClientInbox" element={<ClientInbox />} />
        <Route path="/ClientMessage/:projectId" element={<ClientMessage />} />
        <Route path="/StudentInbox" element={<StudentInbox />} />
        <Route path="/StudentMessage/:projectId" element={<StudentMessage />} />
      </Routes>
    </Router>
  );
}
export default App; // ✅ This default export is required
