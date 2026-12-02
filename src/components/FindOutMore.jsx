
import "../styles/FindOutMore.css";

function FindOutMore({ name, scientificName, recordType }) {
  const searchText =
    recordType?.toLowerCase() === "plant"
      ? scientificName || name
      : name;

  if (!searchText) return null;

  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(searchText)}`;

  return (
    <div className="storycard-find-more">
      <a
        href={googleUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Find Out More...
      </a>
    </div>
  );
}

export default FindOutMore;
