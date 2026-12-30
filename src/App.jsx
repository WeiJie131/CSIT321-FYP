import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import {
    AuthProvider,
    useAuth
} from "./context/AuthContext";

import Home from "./pages/Home";
import Camera from "./pages/Camera";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ApplicationSubmitted from "./pages/ApplicationSubmitted";

// User Admin imports
import AdminRoute from "./components/AdminRoute";
import AdminDashboard from "./pages/admin/AdminDashboard";
import EnthusiastApplications from "./pages/admin/EnthusiastApplications";
import ManageUserAccounts from "./pages/admin/ManageUserAccounts";
import ActivityLogs from "./pages/admin/ActivityLogs";

// Platform Manager imports
import PlatformManagerRoute from "./components/PlatformManagerRoute";
import PlatformManagerDashboard from "./pages/platformManager/PlatformManagerDashboard";
import ReviewContributions from "./pages/platformManager/ReviewContributions";
import ManageStorycards from "./pages/platformManager/ManageStorycards";
import ViewFeedback from "./pages/platformManager/ViewFeedback";
import PlatformActivityLogs from "./pages/platformManager/PlatformActivityLogs";

import EnthusiastRoute from "./components/EnthusiastRoute";
import SuggestEdit from "./pages/enthusiast/SuggestEdit";
import Contributions from "./pages/enthusiast/Contributions";
import StorycardPage from "./pages/StorycardPage";
import Feedback from "./pages/Feedback";
import Favourites from "./pages/Favourites";
import RecognitionHistory from "./pages/RecognitionHistory";
import BackButton from "./components/BackButton";
import Quiz from "./pages/Quiz";
import TrailGames from "./pages/trails/TrailGames";
import TrailPlay from "./pages/trails/TrailPlay";
import TrailLeaderboard from "./pages/trails/TrailLeaderboard";
import { canAccessQuiz } from "./utils/quizAccess";

function ComingSoon({ title }) {

    return (
        <main
            style={{
                padding: "30px",
                textAlign: "center"
            }}
        >

            <div className="gardenlens-back-row">
                <BackButton />
            </div>

            <h1>{title}</h1>

            <p style={{ margin: "20px 0" }}>
                This feature is coming soon.
            </p>

        </main>
    );
}

function ProtectedRoute({ children }) {

    const { user, profile, loading } = useAuth();

    if (loading || (user && !profile)) {
        return <p>Loading...</p>;
    }

    if (!user || profile?.account_status !== "active") {
        return <Navigate to="/login" replace />;
    }

    return children;
}

function QuizRoute({ children }) {
    const { user, profile, loading } = useAuth();

    if (loading || (user && !profile)) {
        return <p>Loading...</p>;
    }

    if (!user || profile?.account_status !== "active") {
        return <Navigate to="/login" replace />;
    }

    if (!canAccessQuiz(user, profile)) {
        return <Navigate to="/" replace />;
    }

    return children;
}

function App() {

    return (
        <BrowserRouter>

            <AuthProvider>

                <Routes>

                    {/* Public pages */}

                    <Route path="/" element={<Home />} />

                    <Route
                        path="/camera"
                        element={<Camera />}
                    />

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    <Route
                        path="/application-submitted"
                        element={<ApplicationSubmitted />}
                    />

                    <Route
                        path="/feedback"
                        element={
                            <ProtectedRoute>
                                <Feedback />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/trails"
                        element={
                            <ProtectedRoute>
                                <TrailGames />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/trails/play/:sessionId"
                        element={
                            <ProtectedRoute>
                                <TrailPlay />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/trails/:trailId/leaderboard"
                        element={
                            <ProtectedRoute>
                                <TrailLeaderboard />
                            </ProtectedRoute>
                        }
                    />

                    {/* Educational quiz - active Locals, Tourists and Plant Enthusiasts only */}
                    <Route
                        path="/quiz"
                        element={
                            <QuizRoute>
                                <Quiz />
                            </QuizRoute>
                        }
                    />

                    {/* Login required pages */}

                    <Route
                        path="/favourites"
                        element={
                            <ProtectedRoute>
                                <Favourites />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/history"
                        element={
                            <ProtectedRoute>
                                <RecognitionHistory />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/account"
                        element={
                            <ProtectedRoute>
                                <ComingSoon
                                    title="Account Details"
                                />
                            </ProtectedRoute>
                        }
                    />

                    {/* Plant Enthusiast pages */}
                    <Route
                        path="/storycards/:classCode/suggest-edit"
                        element={
                            <EnthusiastRoute>
                                <SuggestEdit />
                            </EnthusiastRoute>
                        }
                    />

                    <Route
                        path="/enthusiast/contributions"
                        element={
                            <EnthusiastRoute>
                                <Contributions />
                            </EnthusiastRoute>
                        }
                    />

                    {/* User Admin pages */}

                    <Route
                        path="/admin"
                        element={
                            <AdminRoute>
                                <AdminDashboard />
                            </AdminRoute>
                        }
                    />

                    <Route
                        path="/admin/applications"
                        element={
                            <AdminRoute>
                                <EnthusiastApplications />
                            </AdminRoute>
                        }
                    />

                    <Route
                        path="/admin/users"
                        element={
                            <AdminRoute>
                                <ManageUserAccounts />
                            </AdminRoute>
                        }
                    />

                    <Route
                        path="/admin/activity-logs"
                        element={
                            <AdminRoute>
                                <ActivityLogs />
                            </AdminRoute>
                        }
                    />

                    {/* Platform Manager pages */}

                    <Route
                        path="/platform-manager"
                        element={
                            <PlatformManagerRoute>
                                <PlatformManagerDashboard />
                            </PlatformManagerRoute>
                        }
                    />

                    <Route
                        path="/platform-manager/contributions"
                        element={
                            <PlatformManagerRoute>
                                <ReviewContributions />
                            </PlatformManagerRoute>
                        }
                    />

                    <Route
                        path="/platform-manager/storycards"
                        element={
                            <PlatformManagerRoute>
                                <ManageStorycards />
                            </PlatformManagerRoute>
                        }
                    />

                    <Route
                        path="/platform-manager/feedback"
                        element={
                            <PlatformManagerRoute>
                                <ViewFeedback />
                            </PlatformManagerRoute>
                        }
                    />

                    <Route
                        path="/platform-manager/activity-logs"
                        element={
                            <PlatformManagerRoute>
                                <PlatformActivityLogs />
                            </PlatformManagerRoute>
                        }
                    />

                    <Route path="/storycards/:id" element={<StorycardPage />} />

                    {/* Unknown routes */}

                    <Route
                        path="*"
                        element={<Navigate to="/" replace />}
                    />

                </Routes>

            </AuthProvider>

        </BrowserRouter>
    );
}

export default App;