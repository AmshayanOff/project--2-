const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || "http://localhost:4000";

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem("mechalert_token");
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options?.headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "An error occurred");
    }
    return data;
  } catch (error) {
    // Handle network errors
    if (error instanceof TypeError) {
      if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
        throw new Error(`Cannot connect to server at ${API_URL}. Make sure the backend is running on port 4000.`);
      }
      throw new Error(`Network error: ${error.message}`);
    }
    // Re-throw application errors
    throw error;
  }
}

export const login = (credentials: any) => request<any>("/auth/login", { method: "POST", body: JSON.stringify(credentials) });
export const register = (userData: any) => request<any>("/auth/register", { method: "POST", body: JSON.stringify(userData) });
export const updateProfile = (userId: string, data: any) => request<{ user: any }>(`/auth/update/${userId}`, { method: "PUT", body: JSON.stringify(data) });

export const getApiBaseUrl = () => API_BASE_URL;

export const uploadProfilePhoto = async (userId: string, file: File): Promise<{ user: any; photoUrl: string }> => {
  const token = localStorage.getItem("mechalert_token");
  const formData = new FormData();
  formData.append("profilePhoto", file);

  const headers: HeadersInit = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  try {
    const response = await fetch(`${API_URL}/auth/upload-photo/${userId}`, {
      method: "POST",
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to upload profile photo");
    }
    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
        throw new Error(`Cannot connect to server at ${API_URL}. Make sure the backend is running on port 4000.`);
      }
      throw new Error(`Network error: ${error.message}`);
    }
    throw error;
  }
};

/* DRIVER ENDPOINTS */
export const getDriverRequests = (driverId: string) => request<{ requests: any[] }>(`/drivers/${driverId}/requests`);
export const getNearbyMechanics = (driverId: string, location: string, specialization: string, radius: number = 25) =>
  request<{ mechanics: any[] }>(`/drivers/${driverId}/nearby-mechanics?location=${location}&specialization=${specialization}&radius=${radius}`);
export const sendEmergency = (driverId: string, payload: any) => request<{ request: any }>(`/drivers/${driverId}/emergency`, { method: "POST", body: JSON.stringify(payload) });
export const updateDriverRequest = (requestId: string, payload: any) => request<{ request: any }>(`/drivers/requests/${requestId}/progress`, { method: "PATCH", body: JSON.stringify(payload) });
export const submitRating = (requestId: string, rating: number, review: string) => request<{ request: any }>(`/drivers/requests/${requestId}/rate`, { method: "POST", body: JSON.stringify({ rating, review }) });
export const cancelDriverRequest = (requestId: string, reason: string) => request<{ request: any }>(`/drivers/requests/${requestId}/cancel`, { method: "POST", body: JSON.stringify({ reason }) });

/* MECHANIC ENDPOINTS */
export const getMechanicRequests = (mechanicId: string) => request<{ requests: any[] }>(`/mechanics/${mechanicId}/requests`);
export const setMechanicAvailability = (mechanicId: string, available: boolean) => request<{ mechanic: any }>(`/mechanics/${mechanicId}/availability`, { method: "PATCH", body: JSON.stringify({ available }) });
export const updateMechanicRequest = (mechanicId: string, requestId: string, status: string, quotedAmount?: number, mechanicLocation?: string, eta?: string, reason?: string) =>
  request<{ request: any }>(`/mechanics/${mechanicId}/requests/${requestId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, quotedAmount, mechanicLocation, eta, reason }),
  });
export const sendMechanicMessage = (mechanicId: string, requestId: string, text: string) =>
  request<{ request: any }>(`/mechanics/${mechanicId}/requests/${requestId}/message`, {
    method: "POST",
    body: JSON.stringify({ senderId: mechanicId, text })
  });
export const sendDriverMessage = (requestId: string, driverId: string, text: string) =>
  request<{ request: any }>(`/drivers/requests/${requestId}/message`, {
    method: "POST",
    body: JSON.stringify({ senderId: driverId, text })
  });

/* ADMIN ENDPOINTS */
export const getAdminOverview = () => request<any>("/admin/overview");
export const getAdminUsers = (role?: string) => request<{ users: any[] }>(`/admin/users${role ? `?role=${role}` : ""}`);
export const getAdminRequests = () => request<{ requests: any[] }>("/admin/requests");
export const updateAdminUserStatus = (userId: string, status: string) => request<any>(`/admin/users/${userId}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
export const getAdminPayments = () => request<{ payments: any[] }>("/admin/payments");
