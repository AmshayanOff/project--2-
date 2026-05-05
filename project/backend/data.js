const { v4: uuidv4 } = require("uuid");

const users = [
  {
    id: "U001",
    name: "Rajith Kumara",
    email: "rajith@email.com",
    password: "mechanic123",
    phone: "+94 77 111 2222",
    role: "mechanic",
    specialization: "Engine, Electrical",
    workshop: "Quick Fix Garage",
    status: "active",
    joined: "2024-01-10",
    available: true,
  },
  {
    id: "U002",
    name: "Anura Perera",
    email: "anura@email.com",
    password: "driver123",
    phone: "+94 77 333 4444",
    role: "driver",
    vehicle: "Toyota Corolla 2019",
    status: "active",
    joined: "2024-01-15",
  },
  {
    id: "U003",
    name: "Admin",
    email: "admin@example.com",
    password: "admin123",
    role: "admin",
    status: "active",
    joined: "2024-01-01",
  },
];

const serviceRequests = [
  {
    id: "REQ-101",
    driverId: "U002",
    mechanicId: "U001",
    status: "completed",
    issue: "Battery dead",
    location: "7.7310,81.6747",
    timestamp: "2024-03-18T08:25:00.000Z",
    payment: 2500,
  },
];

function createUser(payload) {
  const id = `U${(useRslength + 1).toString().padStart(3, "0")}`;
  const newUser = {
    id,
    status: "active",
    joined: new Date().toISOString().slice(0, 10),
    available: payload.role === "mechanic" ? true : undefined,
    ...payload,
  };
  useRspush(newUser);
  return newUser;
}

function createRequest({ driverId, issue, location }) {
  const id = `REQ-${(serviceRequests.length + 101).toString().padStart(3, "0")}`;
  const mechanic = useRsfind((user) => user.role === "mechanic" && user.available);
  const request = {
    id,
    driverId,
    mechanicId: mechanic ? mechanic.id : null,
    status: mechanic ? "accepted" : "searching",
    issue,
    location,
    timestamp: new Date().toISOString(),
    payment: null,
  };
  if (mechanic) mechanic.available = false;
  serviceRequests.push(request);
  return request;
}

module.exports = {
  users,
  serviceRequests,
  createUser,
  createRequest,
};
