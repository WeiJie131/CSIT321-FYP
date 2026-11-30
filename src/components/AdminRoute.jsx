import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminRoute({ children }) {

    const {
        user,
        loading,
        isUserAdmin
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

    if (!isUserAdmin) {
        return <Navigate to="/" replace />;
    }

    return children;
}