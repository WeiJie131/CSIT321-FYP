import { useNavigate } from "react-router-dom";
import { ArrowLeft, Construction } from "lucide-react";

export default function AdminComingSoon({ title }) {

    const navigate = useNavigate();

    return (

        <main style={{
            minHeight: "100dvh",
            backgroundColor: "#0d2408",
            color: "#ffffff",
            padding: "24px",
            boxSizing: "border-box"
        }}>

            <button
                type="button"
                onClick={() => navigate("/admin")}
                aria-label="Return to Admin Dashboard"
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "10px 0",
                    border: "none",
                    background: "transparent",
                    color: "#ffffff",
                    fontSize: "15px",
                    cursor: "pointer"
                }}
            >

                <ArrowLeft size={23} />

                Admin Dashboard

            </button>

            <div style={{
                maxWidth: "500px",
                margin: "40px auto",
                padding: "30px 20px",
                backgroundColor: "#f4f3e4",
                color: "#143d2c",
                borderRadius: "15px",
                textAlign: "center"
            }}>

                <Construction size={45} />

                <h2>{title}</h2>

                <p style={{
                    fontSize: "14px",
                    lineHeight: "1.6"
                }}>
                    This feature is currently under development.
                </p>

            </div>

        </main>

    );
}