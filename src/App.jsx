import React, { Suspense, lazy } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import LandingPage from "./components/Landingpage/CommunityConnectLanding.jsx";
import { AuthProvider } from "./context/auth.jsx";
import {
  PortalAuthProvider,
  RequirePortalRole,
} from "./context/portalAuth.jsx";
import LoadingScreen from "./components/LoadingScreen.jsx";
import NavigationWrapper from "./components/NavigationWrapper.jsx";

const BuildingCreativityLanding = lazy(
  () => import("./components/community/BuildingCreativityLanding.jsx")
);
const ServiceFreelancersPage = lazy(
  () => import("./components/marketplace/ServiceFreelancersPage.jsx")
);
const FreelancerPublicProfilePage = lazy(
  () => import("./components/marketplace/FreelancerPublicProfilePage.jsx")
);
const CommunityJoinFormPage = lazy(
  () => import("./components/community/CommunityJoinFormPage.jsx")
);

// Step 3A: Registration, Verification, Login, Recovery & Protected Portals
const RegisterFreelancerPage = lazy(
  () => import("./components/portal/RegisterFreelancerPage.jsx")
);
const RegisterClientPage = lazy(
  () => import("./components/portal/RegisterClientPage.jsx")
);
const VerifyEmailPage = lazy(
  () => import("./components/portal/VerifyEmailPage.jsx")
);
const PortalLoginPage = lazy(
  () => import("./components/portal/PortalLoginPage.jsx")
);
const ForgotPasswordPage = lazy(() =>
  import("./components/portal/PasswordResetPages.jsx").then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import("./components/portal/PasswordResetPages.jsx").then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const FreelancerDashboardPage = lazy(() =>
  import("./components/portal/FreelancerPages.jsx").then((m) => ({
    default: m.FreelancerDashboardPage,
  }))
);
const FreelancerServicesPage = lazy(
  () => import("./components/portal/FreelancerServicesPage.jsx")
);
const FreelancerPortfolioPage = lazy(
  () => import("./components/portal/FreelancerPortfolioPage.jsx")
);
const FreelancerPortfolioEditorPage = lazy(
  () => import("./components/portal/FreelancerPortfolioEditorPage.jsx")
);
const FreelancerProfilePage = lazy(() =>
  import("./components/portal/FreelancerPages.jsx").then((m) => ({
    default: m.FreelancerProfilePage,
  }))
);
const ClientDashboardPage = lazy(() =>
  import("./components/portal/ClientPages.jsx").then((m) => ({
    default: m.ClientDashboardPage,
  }))
);
const ClientEnquiriesListPage = lazy(() =>
  import("./components/portal/ClientEnquiriesPage.jsx").then((m) => ({
    default: m.ClientEnquiriesListPage,
  }))
);
const ClientEnquiryDetailPage = lazy(() =>
  import("./components/portal/ClientEnquiriesPage.jsx").then((m) => ({
    default: m.ClientEnquiryDetailPage,
  }))
);
const ClientProfilePage = lazy(() =>
  import("./components/portal/ClientPages.jsx").then((m) => ({
    default: m.ClientProfilePage,
  }))
);
const ClientFindFreelancersPage = lazy(() =>
  import("./components/portal/ClientMarketplacePages.jsx").then((m) => ({
    default: m.ClientFindFreelancersPage,
  }))
);
const ClientComingSoonPage = lazy(() =>
  import("./components/portal/ClientMarketplacePages.jsx").then((m) => ({
    default: m.ClientComingSoonPage,
  }))
);
const NotificationsPage = lazy(
  () => import("./components/portal/NotificationsPage.jsx")
);
const AccountSettingsPage = lazy(
  () => import("./components/portal/AccountSettingsPage.jsx")
);

// Master Admin Components (lazy-loaded so '/' stays fast)
const MasterAdmin = lazy(
  () => import("./components/master-admin/MasterAdmin.jsx")
);
const MasterAdminLogin = lazy(
  () => import("./components/master-admin/pages/Login.jsx")
);
const MasterAdminDashboard = lazy(
  () => import("./components/master-admin/MasterDashboard.jsx")
);
const FreelancerDetailPage = lazy(
  () => import("./components/master-admin/landing/FreelancerDetailPage.jsx")
);

function withRouteFallback(node) {
  return <Suspense fallback={<LoadingScreen />}>{node}</Suspense>;
}

const router = createBrowserRouter([
  {
    element: <NavigationWrapper />,
    children: [
      { path: "/", element: <LandingPage /> },
      {
        path: "/services/:slug",
        element: withRouteFallback(<ServiceFreelancersPage />),
      },
      {
        path: "/freelancers/:publicId",
        element: withRouteFallback(<FreelancerPublicProfilePage />),
      },
      {
        path: "/building-creativity",
        element: withRouteFallback(<BuildingCreativityLanding />),
      },
      // Legacy Google Forms–style standalone form link (preserved)
      {
        path: "/CommunityJoinForm",
        element: withRouteFallback(<CommunityJoinFormPage />),
      },

      // Public Auth & Onboarding Routes
      {
        path: "/register/freelancer",
        element: withRouteFallback(<RegisterFreelancerPage />),
      },
      {
        path: "/register/client",
        element: withRouteFallback(<RegisterClientPage />),
      },
      {
        path: "/verify-email",
        element: withRouteFallback(<VerifyEmailPage />),
      },
      {
        path: "/freelancer/login",
        element: withRouteFallback(<PortalLoginPage role="freelancer" />),
      },
      {
        path: "/client/login",
        element: withRouteFallback(<PortalLoginPage role="client" />),
      },
      {
        path: "/forgot-password",
        element: withRouteFallback(<ForgotPasswordPage />),
      },
      {
        path: "/reset-password",
        element: withRouteFallback(<ResetPasswordPage />),
      },

      // Protected Freelancer Routes
      {
        path: "/freelancer/dashboard",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <FreelancerDashboardPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/freelancer/services",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <FreelancerServicesPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/freelancer/portfolio",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <FreelancerPortfolioPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/freelancer/portfolio/new",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <FreelancerPortfolioEditorPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/freelancer/portfolio/edit/:projectId",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <FreelancerPortfolioEditorPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/freelancer/profile",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <FreelancerProfilePage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/freelancer/notifications",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <NotificationsPage role="freelancer" />
          </RequirePortalRole>
        ),
      },
      {
        path: "/freelancer/settings",
        element: withRouteFallback(
          <RequirePortalRole
            allowedRole="freelancer"
            loginPath="/freelancer/login"
          >
            <AccountSettingsPage role="freelancer" />
          </RequirePortalRole>
        ),
      },

      // Protected Client Routes
      {
        path: "/client/dashboard",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientDashboardPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/enquiries",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientEnquiriesListPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/enquiries/:id",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientEnquiryDetailPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/find-freelancers",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientFindFreelancersPage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/hires",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientComingSoonPage
              sectionKey="My Hires"
              title="My Hires & Contracts"
              subtitle="Track hired freelancers, onboarding agreements, and active engagement terms once hiring workflows launch."
              highlights={[
                { title: "Offer & Hiring Records", description: "Manage accepted freelancer proposals and scope terms in one place." },
                { title: "Managed Coordination", description: "Scholars Mediatech verifies every freelancer before onboarding." },
                { title: "Direct Project Link", description: "Jump straight from an active hire into deliverables and milestones." },
              ]}
            />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/projects",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientComingSoonPage
              sectionKey="My Projects"
              title="My Projects Workspace"
              subtitle="Structured milestone tracking, file submissions, revision reviews, and delivery sign-offs will appear here."
              highlights={[
                { title: "Milestone Checkpoints", description: "Follow every stage from kickoff to final creative delivery." },
                { title: "Revision Requests", description: "Keep feedback organized against each project deliverable." },
                { title: "Completion History", description: "Archive delivered assets and completed work securely." },
              ]}
            />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/quotations",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientComingSoonPage
              sectionKey="My Quotations"
              title="My Quotations & Proposals"
              subtitle="Compare managed service quotes, timeline estimates, and scope breakdowns prepared against your enquiries."
              highlights={[
                { title: "Scope Breakdown", description: "Review deliverables, pricing tiers, and turnaround times clearly." },
                { title: "Compare & Approve", description: "Accept or request revisions before a project begins." },
                { title: "Linked to Enquiries", description: "Every quote links directly to your submitted service enquiry." },
              ]}
            />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/messages",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientComingSoonPage
              sectionKey="Messages"
              title="Client Messages"
              subtitle="Real-time managed conversations with project coordinators and hired freelancers are coming in the next phase."
              highlights={[
                { title: "Enquiry & Project Threads", description: "Organized conversations tied to each enquiry or active work." },
                { title: "Desktop Push Alerts", description: "Receive instant desktop push alerts when new replies arrive." },
                { title: "File Sharing", description: "Share briefs, references, and review feedback cleanly." },
              ]}
            />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/payments",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientComingSoonPage
              sectionKey="Payments"
              title="Payments & Milestones"
              subtitle="View milestone payment schedules, transaction receipts, and upcoming dues once marketplace billing is activated."
              highlights={[
                { title: "Milestone Tracking", description: "Track upcoming and completed stage payments cleanly." },
                { title: "Secure Gateway", description: "Verified payment processing with instant receipt generation." },
                { title: "Audit History", description: "Download payment records whenever your team needs them." },
              ]}
            />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/invoices",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientComingSoonPage
              sectionKey="Invoices"
              title="GST Invoices & Billing Statements"
              subtitle="Download GST-ready PDF invoices and billing summaries for your completed services and retainers."
              highlights={[
                { title: "PDF Downloads", description: "Clean downloadable tax invoices for your finance records." },
                { title: "Business Details Sync", description: "Automatically uses your verified Client Profile details." },
                { title: "Enquiry & Project Ref", description: "Every invoice references its service code cleanly." },
              ]}
            />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/profile",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientProfilePage />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/reviews",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <ClientComingSoonPage
              sectionKey="Reviews & Ratings"
              title="Reviews & Ratings"
              subtitle="Share verified feedback and ratings for freelancers after project completion."
              highlights={[
                { title: "Verified Work Reviews", description: "Only completed engagements can be rated for authenticity." },
                { title: "Pending Feedback Queue", description: "Quickly rate recently delivered work in one place." },
                { title: "Published History", description: "View and manage the reviews you have submitted." },
              ]}
            />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/notifications",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <NotificationsPage role="client" />
          </RequirePortalRole>
        ),
      },
      {
        path: "/client/settings",
        element: withRouteFallback(
          <RequirePortalRole allowedRole="client" loginPath="/client/login">
            <AccountSettingsPage role="client" />
          </RequirePortalRole>
        ),
      },

      // Master Admin Routes (preserved)
      {
        path: "/master-admin",
        element: withRouteFallback(<MasterAdmin />),
        children: [
          { index: true, element: withRouteFallback(<MasterAdminLogin />) },
          {
            path: "dashboard",
            element: withRouteFallback(<MasterAdminDashboard />),
          },
          {
            path: "freelancers/:id",
            element: withRouteFallback(<FreelancerDetailPage />),
          },
          {
            path: "services",
            element: withRouteFallback(
              <MasterAdminDashboard initialSection="Services & Categories" />
            ),
          },
          {
            path: "subcategories",
            element: withRouteFallback(
              <MasterAdminDashboard initialSection="Subcategories" />
            ),
          },
          {
            path: "skills",
            element: withRouteFallback(
              <MasterAdminDashboard initialSection="Skills Management" />
            ),
          },
          {
            path: "integrations",
            element: withRouteFallback(
              <MasterAdminDashboard initialSection="System Integrations" />
            ),
          },
        ],
      },

      // optional: 404
      { path: "*", element: <div style={{ padding: 24 }}>Not Found</div> },
    ],
  },
]);

export default function App() {
  return (
    <AuthProvider>
      <PortalAuthProvider>
        <div className="min-h-screen bg-white text-gray-800">
          <RouterProvider router={router} fallbackElement={<LoadingScreen />} />
        </div>
      </PortalAuthProvider>
    </AuthProvider>
  );
}
