import { useEffect } from "react";

interface MapProps {
  latitude: number | null;
  longitude: number | null;
}

const GoogleMap = ({ latitude, longitude }: MapProps) => {
  useEffect(() => {
    // Suppress the gen_204 CSP test blocked-by-client noise
    const originalError = console.error;
    console.error = (...args: any[]) => {
      const firstArg = args[0];
      if (
        typeof firstArg === "string" &&
        (firstArg.includes("gen_204") || firstArg.includes("maps.googleapis.com"))
      ) return;
      originalError(...args);
    };

    return () => {
      console.error = originalError; // restore on unmount
    };
  }, []);

  const googleMapUrl = latitude && longitude 
    ? `https://www.google.com/maps?q=${latitude},${longitude}&z=15&output=embed` 
    : null;

  if (!googleMapUrl) {
    return (
      <div className="w-full h-full bg-secondary/10 flex items-center justify-center text-muted-foreground animate-pulse">
        Fetching location...
      </div>
    );
  }

  return (
    <iframe
      title="Live Location Map"
      src={googleMapUrl}
      className="w-full h-full border-0"
      allowFullScreen
      loading="lazy"
    />
  );
};

export default GoogleMap;