import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Phone, FastForward } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default leaflet icons missing in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Create custom icons for differentiation
const driverIcon = new L.Icon({
  ...L.Icon.Default.prototype.options,
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const mechanicIcon = new L.Icon({
  ...L.Icon.Default.prototype.options,
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const selectedMechanicIcon = new L.Icon({
  ...L.Icon.Default.prototype.options,
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Component to recenter map when driver location changes
function RecenterOnDriver({ lat, lng }: { lat: number, lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

interface Mechanic {
  _id: string;
  name: string;
  phone: string;
  specialization: string;
  averageRating: number;
  totalRatings: number;
  distance: string;
  latitude: number;
  longitude: number;
}

interface MechanicsMapProps {
  driverLat: number;
  driverLon: number;
  mechanics: Mechanic[];
  onMechanicSelect?: (mechanic: Mechanic) => void;
  selectedMechanicId?: string;
}


const MechanicsMap = ({
  driverLat,
  driverLon,
  mechanics,
  onMechanicSelect,
  selectedMechanicId,
}: MechanicsMapProps) => {
  const [selectedMechanic, setSelectedMechanic] = useState<Mechanic | null>(null);

  // Use the passed mechanics prop, or empty array if not provided
  const mechanicsList = mechanics && mechanics.length > 0 ? mechanics : [];
  
  // Sync selected mechanic based on props if needed
  useEffect(() => {
    if (selectedMechanicId) {
      const mechanic = mechanicsList.find(m => m._id === selectedMechanicId);
      if (mechanic) {
        setSelectedMechanic(mechanic);
      }
    }
  }, [selectedMechanicId, mechanicsList]);

  return (
    <div className="space-y-4">
      <div className="w-full h-[400px] rounded-lg border border-gray-200 overflow-hidden relative z-0">
        <MapContainer
          center={[driverLat, driverLon]}
          zoom={13}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterOnDriver lat={driverLat} lng={driverLon} />

          <Circle
            center={[driverLat, driverLon]}
            radius={5000} // 25 km
            pathOptions={{
              color: "#60a5fa",
              fillColor: "#93c5fd",
              fillOpacity: 0.1,
              weight: 2
            }}
          />

          <Marker position={[driverLat, driverLon]} icon={driverIcon}>
            <Popup>
              Your Location
            </Popup>
          </Marker>

          {mechanicsList.map((mechanic) => (
            <Marker
              key={mechanic._id}
              position={[mechanic.latitude, mechanic.longitude]}
              icon={selectedMechanicId === mechanic._id ? selectedMechanicIcon : mechanicIcon}
              eventHandlers={{
                click: () => {
                  setSelectedMechanic(mechanic);
                  if (onMechanicSelect) {
                    onMechanicSelect(mechanic);
                  }
                },
              }}
            >
              <FastForward />
              <Popup>
                <strong>{mechanic.name}</strong><br />
                {mechanic.specialization}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Selected Mechanic Info Card */}
      {selectedMechanic && (
        <Card className="border-2 border-green-500 bg-green-50">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{selectedMechanic.name}</h3>
                  <p className="text-sm text-gray-600">{selectedMechanic.specialization}</p>
                </div>
                <Badge variant="default">{selectedMechanic.distance} km away</Badge>
              </div>

              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <Phone className="w-4 h-4 text-gray-600" />
                  <span>{selectedMechanic.phone}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span>{selectedMechanic.averageRating.toFixed(1)}</span>
                  <span className="text-gray-600">({selectedMechanic.totalRatings})</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mechanics List */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-gray-700">Available Mechanics</h3>
        <div className="grid gap-2 max-h-[200px] overflow-y-auto">
          {mechanicsList.map((mechanic) => (
            <Card
              key={mechanic._id}
              className={`cursor-pointer transition-all ${selectedMechanicId === mechanic._id
                  ? "border-2 border-green-500 bg-green-50"
                  : "hover:border-gray-400"
                }`}
              onClick={() => {
                setSelectedMechanic(mechanic);
                if (onMechanicSelect) {
                  onMechanicSelect(mechanic);
                }
              }}
            >
              <CardContent className="pt-3 pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{mechanic.name}</p>
                    <p className="text-xs text-gray-600">{mechanic.specialization}</p>
                    <div className="mt-1 flex items-center gap-2">

                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="flex items-center gap-1 justify-end">
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      <span className="text-xs font-semibold">{mechanic.averageRating.toFixed(1)}</span>
                    </div>
                    <p className="text-xs text-gray-600">{mechanic.distance} km</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MechanicsMap;
