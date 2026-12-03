const hostname = window.location.hostname;

let API_URL;
let ML_API_URL;

if (import.meta.env.DEV) {

    // Laptop or mobile Wi-Fi development
    // Default backend port is 5000. On a Mac, port 5000 is often taken by
    // AirPlay Receiver, so add VITE_API_PORT=5001 to the root .env file
    // (and PORT=5001 in backend/.env) if you run the backend on 5001.
    const apiPort = import.meta.env.VITE_API_PORT || 5000;
    API_URL = `http://${hostname}:${apiPort}`;
    ML_API_URL = `http://${hostname}:8000`;

} else {

    // Production deployment on Netlify
    API_URL = import.meta.env.VITE_API_URL;
    ML_API_URL = import.meta.env.VITE_ML_API_URL;

}

// Remove trailing slashes
API_URL = API_URL?.replace(/\/+$/, "");
ML_API_URL = ML_API_URL?.replace(/\/+$/, "");

export { API_URL, ML_API_URL };