const requestModel = require("../models/requestModel");
const userModel = require("../models/userModel");

async function getMechanicRequests(req, res) {
  const { mechanicId } = req.params;
  const mechanic = await userModel.findUserById(mechanicId);

  if (!mechanic || mechanic.role !== "mechanic") {
    return res.status(404).json({ message: "Mechanic not found" });
  }

  const requests = await requestModel.getRequestsByMechanic(mechanicId);
  res.json({ requests });
}

async function setAvailability(req, res) {
  const { mechanicId } = req.params;
  const { available } = req.body;

  if (available === undefined) {
    return res.status(400).json({ message: "available is required" });
  }

  const mechanic = await userModel.setAvailability(mechanicId, Boolean(available));
  if (!mechanic) {
    return res.status(404).json({ message: "Mechanic not found" });
  }

  res.json({ mechanic });
}

async function handleStatusUpdate(req, res) {
  const { mechanicId, requestId } = req.params;
  const { status, quotedAmount, mechanicLocation, eta, reason } = req.body;

  if (!status) return res.status(400).json({ message: "Status required" });

  let updated;
  if (status === "accepted") {
    updated = await requestModel.acceptRequest(requestId, mechanicId, eta);
  } else if (status === "declined") {
    updated = await requestModel.rejectRequest(requestId, mechanicId);
  } else if (status === "cancelled") {
    updated = await requestModel.cancelRequest(requestId, reason);
  } else {
    updated = await requestModel.updateRequestStatus(requestId, status, undefined, undefined, quotedAmount, mechanicLocation, undefined, eta);
  }

  if (!updated) {
    return res.status(404).json({ message: "Request unable to process" });
  }

  res.json({ request: updated });
}

async function sendMessage(req, res) {
  const { requestId } = req.params;
  const { senderId, text } = req.body;

  if (!text) return res.status(400).json({ message: "Message text required" });

  const updated = await requestModel.sendMessage(requestId, senderId, text, "mechanic");
  if (!updated) return res.status(444).json({ message: "Request unable to process" });

  res.json({ request: updated });
}

module.exports = { getMechanicRequests, setAvailability, handleStatusUpdate, sendMessage };
