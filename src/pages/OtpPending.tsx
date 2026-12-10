// pages/OtpPending.tsx
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useBlockUser,
  useGetOtpPendingTrips,
  useNotifyAllOtpTrips,
  useNotifyOtpTrip,
  useUnblockUser,
  type OtpPendingTrip,
  type OtpPerson,
} from "@/hooks/otp-pending/useOtpPending";
import { useState } from "react";

const tripLabels: Record<OtpPendingTrip["tripType"], string> = {
  RIDE: "Ride",
  RETURN: "Return",
  SHARE_VEHICLE: "Share Vehicle",
};

// Server UTC, admin Dhaka somoy dekhbe
const formatTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        timeZone: "Asia/Dhaka",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const isBlocked = (p?: OtpPerson) =>
  !!p?.activityBlockedUntil && new Date(p.activityBlockedUntil) > new Date();

export default function OtpPending() {
  const { data: trips = [], isLoading } = useGetOtpPendingTrips();
  const { mutate: notify } = useNotifyOtpTrip();
  const { mutate: notifyAll, isPending: isNotifyingAll } =
    useNotifyAllOtpTrips();
  const { mutate: blockUser, isPending: isBlocking } = useBlockUser();
  const { mutate: unblockUser } = useUnblockUser();

  const [notifyingId, setNotifyingId] = useState<string | null>(null);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  // Block dialog: kake block korbe
  const [blockTarget, setBlockTarget] = useState<OtpPerson | null>(null);
  const [hours, setHours] = useState(24);
  const [reason, setReason] = useState("OTP not verified");

  const handleNotify = (trip: OtpPendingTrip) => {
    setNotifyingId(trip.tripId);
    notify(
      { tripType: trip.tripType, tripId: trip.tripId },
      { onSettled: () => setNotifyingId(null) },
    );
  };

  const handleUnblock = (userId: string) => {
    setUnblockingId(userId);
    unblockUser(userId, { onSettled: () => setUnblockingId(null) });
  };

  const handleBlock = () => {
    if (!blockTarget || hours <= 0) return;
    blockUser(
      { userId: blockTarget._id, hours, reason: reason || undefined },
      { onSuccess: () => setBlockTarget(null) },
    );
  };

  const renderPerson = (p?: OtpPerson) => {
    if (!p) return <span className="text-gray-400">—</span>;
    const blocked = isBlocked(p);
    return (
      <div className="flex flex-col gap-1.5 min-w-[160px]">
        <div>
          <div className="font-medium text-gray-900">{p.name ?? "—"}</div>
          <div className="text-xs text-gray-500">{p.phoneNumber}</div>
        </div>
        {blocked ? (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700"
              title={p.activityBlockReason}
            >
              {new Date(p.activityBlockedUntil!).getUTCFullYear() >= 9999
                ? "Blocked until unblocked"
                : `Blocked until ${formatTime(p.activityBlockedUntil)}`}
            </span>
            <button
              onClick={() => handleUnblock(p._id)}
              disabled={unblockingId !== null}
              className="text-xs font-medium text-blue-600 hover:underline disabled:opacity-50"
            >
              {unblockingId === p._id ? "Unblocking..." : "Unblock"}
            </button>
          </div>
        ) : (
          <button
            onClick={() => setBlockTarget(p)}
            className="self-start rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            Block
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-gray-900">
            OTP Pending
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Trips whose OTP was not verified within 10 minutes of the trip
            time. Until it is verified, the passenger and the driver cannot
            book, post or bid in the app.
          </p>
        </div>
        {/* Sob trip er passenger + driver ke notification */}
        <button
          onClick={() => notifyAll()}
          disabled={trips.length === 0 || isNotifyingAll || notifyingId !== null}
          className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-gray-950 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          {isNotifyingAll ? "Sending..." : `Send to All (${trips.length})`}
        </button>
      </div>

      <div className="rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left whitespace-nowrap">
            <tr>
              <th className="px-4 py-3 font-medium">Trip</th>
              <th className="px-4 py-3 font-medium">Route</th>
              <th className="px-4 py-3 font-medium">Fare</th>
              <th className="px-4 py-3 font-medium">Passenger</th>
              <th className="px-4 py-3 font-medium">Driver</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : trips.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  No trips with pending OTP
                </td>
              </tr>
            ) : (
              trips.map((trip) => (
                <tr key={trip.tripId} className="hover:bg-gray-50 align-top">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-gray-900">
                      {tripLabels[trip.tripType]}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatTime(trip.startTime)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {trip.from ?? "—"} → {trip.to ?? "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-gray-900">
                      ৳{Math.round((trip.fare ?? 0) * 100) / 100}
                    </div>
                    <div className="text-xs text-gray-500 capitalize">
                      {trip.paymentMethod ?? "bkash"}
                    </div>
                  </td>
                  <td className="px-4 py-3">{renderPerson(trip.passenger)}</td>
                  <td className="px-4 py-3">{renderPerson(trip.driver)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleNotify(trip)}
                      disabled={notifyingId !== null || isNotifyingAll}
                      className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      {notifyingId === trip.tripId
                        ? "Sending..."
                        : "Send Notification"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Block dialog */}
      <Dialog
        open={!!blockTarget}
        onOpenChange={(v) => !v && setBlockTarget(null)}
      >
        <DialogContent className="sm:max-w-md fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <DialogHeader>
            <DialogTitle>Block {blockTarget?.name}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-sm text-gray-500">
              The user will not be able to book, post or bid in the app until
              the block ends.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="blockHours">Hours (max 720)</Label>
              <Input
                id="blockHours"
                type="number"
                min={1}
                max={720}
                value={hours || ""}
                onChange={(e) => setHours(Number(e.target.value))}
                disabled={isBlocking}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="blockReason">Reason</Label>
              <Input
                id="blockReason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={isBlocking}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setBlockTarget(null)}
              disabled={isBlocking}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleBlock}
              disabled={isBlocking || hours <= 0 || hours > 720}
            >
              {isBlocking ? "Blocking..." : "Block"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
