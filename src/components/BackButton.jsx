import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import "../styles/BackButton.css";

function BackButton({
    to = "/",
    label = "Back to Home",
    className = "",
    onClick
}) {
    return (
        <Link
            to={to}
            className={`gardenlens-back-button ${className}`.trim()}
            onClick={onClick}
            aria-label={label}
        >
            <ArrowLeft size={20} aria-hidden="true" />
            <span>{label}</span>
        </Link>
    );
}

export default BackButton;