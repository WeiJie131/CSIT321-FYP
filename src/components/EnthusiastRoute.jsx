
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function EnthusiastRoute({ children }) {
  const { user, loading, isPlantEnthusiast } = useAuth();

  if (loading) {
    return <p>Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isPlantEnthusiast) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default EnthusiastRoute;
