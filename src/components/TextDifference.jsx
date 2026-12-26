import { diffWords } from "diff";

import "../styles/platformManager/StorycardVerification.css";

export default function TextDifference({
    originalText = "",
    proposedText = "",
    mode = "proposed"
}) {

    const differences = diffWords(
        originalText || "",
        proposedText || ""
    );

    return (
        <span className="text-difference">

            {differences.map((part, index) => {

                if (mode === "current" && part.added) {
                    return null;
                }

                if (mode === "proposed" && part.removed) {
                    return null;
                }

                if (part.added) {
                    return (
                        <span
                            key={index}
                            className="text-added"
                        >
                            {part.value}
                        </span>
                    );
                }

                if (part.removed) {
                    return (
                        <span
                            key={index}
                            className="text-removed"
                        >
                            {part.value}
                        </span>
                    );
                }

                return (
                    <span key={index}>
                        {part.value}
                    </span>
                );
            })}

        </span>
    );
}