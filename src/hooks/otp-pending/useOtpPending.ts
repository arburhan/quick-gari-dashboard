// hooks/otp-pending/useOtpPending.ts
import { api } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

// ─── Types ────────────────────────────────────────────────────────

export type OtpTripType = "RIDE" | "RETURN" | "SHARE_VEHICLE";

export interface OtpPerson {
  _id: string;
  name: string;
  email?: string;
  phoneNumber?: string;
  activityBlockedUntil?: string;
  activityBlockReason?: string;
}

// Start time + 10 min par, OTP verify hoyni
export interface OtpPendingTrip {
  tripType: OtpTripType;
  tripId: string;
  startTime: string;
  from?: string;
  to?: string;
  fare?: number;
  paymentMethod?: "bkash" | "cash";
  passenger?: OtpPerson;
  driver?: OtpPerson;
}

type ApiError = { response?: { data?: { message?: string } } };

const onApiError = (fallback: string) => (err: ApiError) => {
  toast.error(err?.response?.data?.message ?? fallback);
};

// ─── Hooks ────────────────────────────────────────────────────────

export function useGetOtpPendingTrips() {
  return useQuery({
    queryKey: ["otp-pending"],
    queryFn: async () => {
      const response = await api.get<{ data: OtpPendingTrip[] }>(
        "/api/v1/user/admin/otp-pending",
      );
      return response.data.data;
    },
    staleTime: 1000 * 30,
  });
}

// Passenger + driver duijon ke notification, click korle app er History te oi trip
export function useNotifyOtpTrip() {
  return useMutation({
    mutationFn: async (body: { tripType: OtpTripType; tripId: string }) => {
      const response = await api.post(
        "/api/v1/user/admin/otp-pending/notify",
        body,
      );
      return response.data;
    },
    onSuccess: (res) => {
      toast.success(res?.message ?? "Notification sent");
    },
    onError: onApiError("Failed to send notification"),
  });
}

// OTP baki sob trip er passenger + driver ke ekbare
export function useNotifyAllOtpTrips() {
  return useMutation({
    mutationFn: async () => {
      const response = await api.post(
        "/api/v1/user/admin/otp-pending/notify-all",
      );
      return response.data;
    },
    onSuccess: (res) => {
      toast.success(res?.message ?? "Notification sent");
    },
    onError: onApiError("Failed to send notifications"),
  });
}

// Block: ei somoy porjonto (ba permanent = unblock na kora porjonto)
// app e ride / bid / booking / post bondho
export function useBlockUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      hours,
      permanent,
      reason,
    }: {
      userId: string;
      hours?: number;
      permanent?: boolean;
      reason?: string;
    }) => {
      const response = await api.patch(`/api/v1/user/admin/${userId}/block`, {
        hours,
        permanent,
        reason,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("User blocked");
      queryClient.invalidateQueries({ queryKey: ["otp-pending"] });
      queryClient.invalidateQueries({ queryKey: ["user"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: onApiError("Failed to block user"),
  });
}

export function useUnblockUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const response = await api.patch(`/api/v1/user/admin/${userId}/unblock`);
      return response.data;
    },
    onSuccess: () => {
      toast.success("User unblocked");
      queryClient.invalidateQueries({ queryKey: ["otp-pending"] });
      queryClient.invalidateQueries({ queryKey: ["user"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: onApiError("Failed to unblock user"),
  });
}
