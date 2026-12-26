
import re


def chunk_wikipedia_text(text):

    # Remove unnecessary article sections
    text = re.split(
        r"(?im)^==\s*(References|External links|"
        r"Further reading|See also|Bibliography|"
        r"Notes)\s*==\s*$",
        text
    )[0]

    # Separate Wikipedia article sections
    sections = re.split(
        r"(?m)^==\s*([^=\n]+?)\s*==\s*$",
        text
    )

    chunks = []

    def add_chunks(section_name, content):

        paragraphs = re.split(r"\n+", content.strip())

        for paragraph in paragraphs:

            # Clean unnecessary whitespace
            paragraph = re.sub(
                r"\s+", " ", paragraph
            ).strip()

            if not paragraph:
                continue

            # Split paragraphs into smaller sentences
            sentences = re.split(
                r"(?<=[.!?])\s+(?=[A-Z])",
                paragraph
            )

            for sentence in sentences:

                sentence = sentence.strip()

                if len(sentence) >= 20:

                    chunks.append({
                        "section": section_name,
                        "text": sentence
                    })

    # Process introduction
    add_chunks("overview", sections[0])

    # Process remaining sections
    for i in range(1, len(sections), 2):

        section_name = sections[i].strip().lower()
        content = sections[i + 1]

        add_chunks(section_name, content)

    return chunks
