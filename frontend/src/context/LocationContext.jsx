import { createContext, useContext, useEffect, useState } from "react";
import { hasGoogleMapsApiKey, reverseGeocode } from "../utils/googleMaps";

const LOCATION_STORAGE_KEY = "markethub_delivery_location";
const LocationContext = createContext();

function readSavedLocation() {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getGeolocationErrorMessage(error) {
  if (!error) return "Could not get your location.";
  if (error.code === 1) {
    return "Location permission denied. Allow Location access in your browser site settings and try again.";
  }
  if (error.code === 2) {
    return "Location position is unavailable right now. Turn on device GPS/Location Services or search manually.";
  }
  if (error.code === 3) {
    return "Location request timed out. Please try again or search by area/pincode.";
  }
  return error.message || "Could not get your location.";
}

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(readSavedLocation);
  const [permissionState, setPermissionState] = useState(() =>
    typeof navigator !== "undefined" && "geolocation" in navigator
      ? "prompt"
      : "unsupported"
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    try {
      if (location) {
        localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
      } else {
        localStorage.removeItem(LOCATION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, [location]);

  // Monitor browser geolocation permission state live
  useEffect(() => {
    if (
      typeof navigator === "undefined" ||
      !navigator.permissions ||
      typeof navigator.permissions.query !== "function"
    ) {
      return undefined;
    }

    let active = true;
    let statusObj = null;

    navigator.permissions
      .query({ name: "geolocation" })
      .then((status) => {
        if (!active) return;
        statusObj = status;
        setPermissionState(status.state);
        status.onchange = () => {
          setPermissionState(status.state);
        };
      })
      .catch(() => {
        // Some browsers reject querying geolocation permissions
      });

    return () => {
      active = false;
      if (statusObj) {
        statusObj.onchange = null;
      }
    };
  }, []);

  function openModal() {
    setError("");
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
  }

  function requestCurrentLocation() {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        const message = "Your browser does not support Geolocation.";
        setPermissionState("unsupported");
        setError(message);
        resolve({ success: false, error: message });
        return;
      }

      setIsLoading(true);
      setError("");

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = Number(position.coords.latitude.toFixed(6));
          const lng = Number(position.coords.longitude.toFixed(6));
          setPermissionState("granted");

          try {
            const addr = await reverseGeocode(lat, lng);
            const detected = {
              lat,
              lng,
              formattedAddress:
                addr.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
              city: addr.city || "",
              state: addr.state || "",
              postalCode: addr.postalCode || "",
              country: addr.country || "",
              source: addr.source || "gps",
              accuracy: Math.round(position.coords.accuracy || 0),
            };
            setIsLoading(false);
            resolve({ success: true, location: detected });
          } catch {
            // Coordinates still succeeded even if reverse geocoding failed (e.g. offline)
            const fallback = {
              lat,
              lng,
              formattedAddress: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
              city: "",
              state: "",
              postalCode: "",
              country: "",
              source: "gps-coords",
              accuracy: Math.round(position.coords.accuracy || 0),
            };
            setError(
              "GPS location found, but address lookup failed. You can type your address below."
            );
            setIsLoading(false);
            resolve({ success: true, location: fallback });
          }
        },
        (geoError) => {
          if (geoError?.code === 1) {
            setPermissionState("denied");
          }
          const message = getGeolocationErrorMessage(geoError);
          setError(message);
          setIsLoading(false);
          resolve({ success: false, error: message });
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        }
      );
    });
  }

  function saveLocation(nextLocation) {
    setLocation({
      ...nextLocation,
      updatedAt: new Date().toISOString(),
    });
    setError("");
    setIsModalOpen(false);
  }

  function clearLocation() {
    setLocation(null);
    setError("");
  }

  return (
    <LocationContext.Provider
      value={{
        location,
        permissionState,
        isLoading,
        error,
        setError,
        isModalOpen,
        openModal,
        closeModal,
        hasApiKey: hasGoogleMapsApiKey(),
        requestCurrentLocation,
        saveLocation,
        clearLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error("useLocation must be used within a LocationProvider");
  }
  return context;
}
