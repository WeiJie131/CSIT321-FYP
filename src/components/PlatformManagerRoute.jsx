import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PlatformManagerRoute({ children }) {
    const {
        user,
        loading,
        isPlatformManager
    } = useAuth();

    if (loading) {
        return (
            <main style={{
                padding: "30px",
                textAlign: "center"
            }}>
                <p>Loading...</p>
            </main>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!isPlatformManager) {
        return <Navigate to="/" replace />;
    }

    return children;
}