import { X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { canAccessQuiz } from "../utils/quizAccess";

function Sidebar({ isOpen, onClose }) {

    const {
        user,
        profile,
        loading,
        isUserAdmin,
        isPlatformManager,
        isPlantEnthusiast,
        logout
    } = useAuth();

    const navigate = useNavigate();

    async function handleLogout() {

        try {
            await logout();
            onClose();
            navigate("/");
        } catch {
            alert("Unable to log out. Please try again.");
        }
    }

    return (
        <>
            {isOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={onClose}
                />
            )}

            <aside
                className={`sidebar ${isOpen ? "sidebar-open" : ""
                    }`}
                inert={!isOpen}
            >

                <div className="sidebar-header">

                    <h2>GardenLens</h2>

                    <button
                        className="close-button"
                        onClick={onClose}
                        aria-label="Close navigation menu"
                    >
                        <X size={25} />
                    </button>

                </div>

                <nav className="sidebar-links">

                    {user && profile && (
                        <p className="sidebar-welcome">
                            Welcome, {profile.full_name}
                        </p>
                    )}

                    {!isUserAdmin && !isPlatformManager && (
                        <>

                            <Link to="/" onClick={onClose}>
                                Home
                            </Link>

                            <Link to="/trails" onClick={onClose}>
                                Trail Games
                            </Link>

                            {!loading && canAccessQuiz(user, profile) && (
                                <Link to="/quiz" onClick={onClose}>
                                    Quiz
                                </Link>
                            )}

                            <Link to="/favourites" onClick={onClose}>
                                Favourites
                            </Link>

                            <Link to="/history" onClick={onClose}>
                                Recognition History
                            </Link>

                            <Link to="/feedback" onClick={onClose}>
                                Feedback Form
                            </Link>

                            {/* Plant Enthusiast navigation */}
                            {isPlantEnthusiast && (
                                <Link
                                    to="/enthusiast/contributions"
                                    onClick={onClose}
                                >
                                    My Contributions
                                </Link>
                            )}

                            {/* User Admin navigation */}

                            {isUserAdmin && (
                                <Link to="/admin" onClick={onClose}>
                                    Admin Dashboard
                                </Link>
                            )}
                        </>
                    )}

                    <hr />

                    {user ? (

                        <button
                            className="sidebar-logout"
                            onClick={handleLogout}
                        >
                            Log Out
                        </button>

                    ) : (

                        <>
                            <Link to="/login" onClick={onClose}>
                                Login
                            </Link>

                            <Link to="/register" onClick={onClose}>
                                Register
                            </Link>
                        </>

                    )}

                </nav>

            </aside>
        </>
    );
}

export default Sidebar;