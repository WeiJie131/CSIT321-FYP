import { useNavigate } from "react-router-dom";
import { ArrowLeft, Construction } from "lucide-react";
import BackButton from "../../components/BackButton";

export default function AdminComingSoon({ title }) {

   

    return (

        <main style={{
            minHeight: "100dvh",
            backgroundColor: "#0d2408",
            color: "#ffffff",
            padding: "24px",
            boxSizing: "border-box"
        }}>

            <BackButton
                to="/admin"
                label="Back to Dashboard"
                className="gardenlens-back-button-light"
            />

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