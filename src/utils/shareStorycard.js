function loadImage(src) {
    return new Promise((resolve, reject) => {
        if (!src) {
            resolve(null);
            return;
        }

        const img = new Image();

        img.crossOrigin = "anonymous";

        img.onload = () => resolve(img);
        img.onerror = () => reject(
            new Error("Unable to load storycard image.")
        );

        img.src = src;
    });
}

// Draw an image without stretching its proportions.
function drawCover(ctx, img, x, y, width, height) {
    const scale = Math.max(
        width / img.width,
        height / img.height
    );

    const sourceWidth = width / scale;
    const sourceHeight = height / scale;

    const sourceX = (img.width - sourceWidth) / 2;
    const sourceY = (img.height - sourceHeight) / 2;

    ctx.drawImage(
        img,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        x,
        y,
        width,
        height
    );
}

// Wrap long text so that it fits inside the image.
function wrapText(ctx, text, maxWidth) {
    const words = String(text || "").trim().split(/\s+/);
    const lines = [];

    let line = "";

    for (const word of words) {
        const testLine = line ? `${line} ${word}` : word;

        if (ctx.measureText(testLine).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = testLine;
        }
    }

    if (line) {
        lines.push(line);
    }

    return lines;
}

// Draw text with a maximum number of lines.
function drawWrappedText(
    ctx,
    text,
    x,
    y,
    maxWidth,
    lineHeight,
    maxLines
) {
    const lines = wrapText(ctx, text, maxWidth);
    const visibleLines = lines.slice(0, maxLines);

    if (lines.length > maxLines) {
        let lastLine = visibleLines[maxLines - 1];

        while (
            lastLine.length > 0 &&
            ctx.measureText(`${lastLine}…`).width > maxWidth
        ) {
            lastLine = lastLine.slice(0, -1);
        }

        visibleLines[maxLines - 1] = `${lastLine.trim()}…`;
    }

    visibleLines.forEach((line, index) => {
        ctx.fillText(
            line,
            x,
            y + index * lineHeight,
            maxWidth
        );
    });

    return y + visibleLines.length * lineHeight;
}

// Generate the GardenLens storycard image.
export async function generateStorycardImage({
    storycard,
    image,
    format = "standard"
}) {
    if (!storycard) {
        throw new Error("Storycard information is unavailable.");
    }

    const isStory = format === "story";

    const width = 1080;
    const height = isStory ? 1920 : 1350;

    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("Image generation is not supported.");
    }

    const [photo, logo] = await Promise.all([
        loadImage(image),
        loadImage("/gardenlens.png")
    ]);

    // GardenLens colour scheme.
    const cream = "#f8f7ef";
    const darkGreen = "#10280d";
    const headingGreen = "#20532b";
    const textGreen = "#384b39";

    // Background.
    ctx.fillStyle = cream;
    ctx.fillRect(0, 0, width, height);

    // Leave additional safe space for Instagram Story controls.
    const topSpace = isStory ? 220 : 0;
    const bottomSpace = isStory ? 240 : 0;

    const photoHeight = isStory ? 680 : 620;
    const titleHeight = 180;
    const padding = 48;

    // Storycard photograph.
    if (photo) {
        drawCover(
            ctx,
            photo,
            0,
            topSpace,
            width,
            photoHeight
        );
    } else {
        ctx.fillStyle = "#dfe9d8";

        ctx.fillRect(
            0,
            topSpace,
            width,
            photoHeight
        );

        ctx.fillStyle = headingGreen;
        ctx.font = "bold 52px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
            "GardenLens",
            width / 2,
            topSpace + photoHeight / 2
        );

        ctx.textAlign = "left";
    }

    // Dark green title section.
    const titleY = topSpace + photoHeight;

    ctx.fillStyle = darkGreen;

    ctx.fillRect(
        0,
        titleY,
        width,
        titleHeight
    );

    ctx.textBaseline = "top";
    ctx.fillStyle = cream;
    ctx.font = "bold 54px Arial";

    const nameEnd = drawWrappedText(
        ctx,
        storycard.name || "GardenLens Storycard",
        padding,
        titleY + 22,
        width - padding * 2,
        60,
        2
    );

    // Scientific name.
    if (storycard.scientific_name) {
        ctx.fillStyle = "#dce8ce";
        ctx.font = "italic 30px Arial";

        ctx.fillText(
            storycard.scientific_name,
            padding,
            nameEnd + 4,
            width - padding * 2
        );
    }

    // Overview heading.
    const overviewY = titleY + titleHeight + 36;

    ctx.fillStyle = headingGreen;
    ctx.font = "bold 42px Arial";

    ctx.fillText(
        "Overview",
        padding,
        overviewY
    );

    // Overview content.
    ctx.fillStyle = textGreen;
    ctx.font = "34px Arial";

    const textStart = overviewY + 65;
    const lineHeight = 46;

    // Reserve space for the garden name and logo.
    const footerY = height - bottomSpace - 155;

    const maxLines = Math.max(
        1,
        Math.floor(
            (footerY - textStart - 20) / lineHeight
        )
    );

    drawWrappedText(
        ctx,
        storycard.overview || "Discover more with GardenLens.",
        padding,
        textStart,
        width - padding * 2,
        lineHeight,
        maxLines
    );

    // Singapore Botanic Gardens text.
    ctx.fillStyle = darkGreen;
    ctx.font = "bold 27px Arial";

    ctx.fillText(
        "Singapore Botanic Gardens",
        padding,
        footerY
    );

    // Existing GardenLens logo.
    if (logo) {
        const maxLogoWidth = 250;
        const maxLogoHeight = 90;

        const logoScale = Math.min(
            maxLogoWidth / logo.width,
            maxLogoHeight / logo.height
        );

        const logoWidth = logo.width * logoScale;
        const logoHeight = logo.height * logoScale;

        ctx.drawImage(
            logo,
            (width - logoWidth) / 2,
            footerY + 40,
            logoWidth,
            logoHeight
        );
    }

    // Convert canvas into a PNG file.
    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
            if (result) {
                resolve(result);
            } else {
                reject(
                    new Error("Unable to generate storycard image.")
                );
            }
        }, "image/png");
    });

    const safeName = String(storycard.name || "storycard")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    return new File(
        [blob],
        `gardenlens-${safeName || "storycard"}-${format}.png`,
        { type: "image/png" }
    );
}

// Download the generated image.
export function downloadStorycard(file) {
    const url = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = url;
    link.download = file.name;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

// Check whether native file sharing is supported.
export function canShareStorycard(file) {
    if (
        !file ||
        typeof navigator.share !== "function" ||
        typeof navigator.canShare !== "function"
    ) {
        return false;
    }

    try {
        return navigator.canShare({
            files: [file]
        });
    } catch {
        return false;
    }
}

// Open the device's native sharing menu.
export async function shareStorycard(file) {
    if (!canShareStorycard(file)) {
        return false;
    }

    await navigator.share({
        files: [file]
    });

    return true;
}