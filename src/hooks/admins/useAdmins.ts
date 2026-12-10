// hooks/admins/useAdmins.ts
import { api } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export interface Admin {
  _id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  createdAt?: string;
  // .env er default admin: bad deya jay na
  isDefault: boolean;
}

type ApiError = { response?: { data?: { message?: string } } };

const onApiError = (fallback: string) => (err: ApiError) => {
  toast.error(err?.response?.data?.message ?? fallback);
};

export function useGetAdmins() {
  return useQuery({
    queryKey: ["admins"],
    queryFn: async () => {
      const response = await api.get<{ data: Admin[] }>(
        "/api/v1/user/admin/admins",
      );
      return response.data.data;
    },
  });
}

// Registered user ke admin banano (email diye)
export function useAddAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (email: string) => {
      const response = await api.post("/api/v1/user/admin/admins", { email });
      return response.data;
    },
    onSuccess: () => {
      toast.success("Admin added");
      queryClient.invalidateQueries({ queryKey: ["admins"] });
    },
    onError: onApiError("Failed to add admin"),
  });
}

export function useRemoveAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (adminId: string) => {
      const response = await api.delete(`/api/v1/user/admin/admins/${adminId}`);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Admin removed");
      queryClient.invalidateQueries({ queryKey: ["admins"] });
    },
    onError: onApiError("Failed to remove admin"),
  });
}
