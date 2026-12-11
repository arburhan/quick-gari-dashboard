import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useGetUserById } from "@/hooks";
import type { UserAddress } from "@/hooks/users/useGetUsers";
import { useAuth } from "@/hooks/auth";
import { useBlockUser, useUnblockUser } from "@/hooks/otp-pending/useOtpPending";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

// Thikana ek line e: village, union, upazila, district
const formatAddress = (a?: UserAddress) =>
  [a?.village, a?.union, a?.upazila, a?.district].filter(Boolean).join(", ") ||
  "-";

// Chobi: click korle notun tab e full size
const PhotoBox = ({ src, label }: { src?: string | null; label: string }) => (
  <div>
    <p className="text-xs text-gray-500 mb-1">{label}</p>
    {src ? (
      <a href={src} target="_blank" rel="noopener noreferrer">
        <img
          src={src}
          alt={label}
          className="h-40 w-full max-w-xs rounded-md border border-gray-200 object-cover hover:opacity-90"
        />
      </a>
    ) : (
      <div className="flex h-40 w-full max-w-xs items-center justify-center rounded-md border border-dashed border-gray-300 text-sm text-gray-400">
        Not uploaded
      </div>
    )}
  </div>
);

// "Until unblocked" block: backend 9999 sal porjonto rakhe
const isPermanentBlock = (iso?: string) =>
  !!iso && new Date(iso).getUTCFullYear() >= 9999;

export default function UserDetail() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { data: userData, isLoading } = useGetUserById(userId || null);
  const { user: me } = useAuth();
  const { mutate: blockUser, isPending: isBlocking } = useBlockUser();
  const { mutate: unblockUser, isPending: isUnblocking } = useUnblockUser();

  // Block dialog
  const [blockOpen, setBlockOpen] = useState(false);
  const [permanent, setPermanent] = useState(false);
  const [hours, setHours] = useState(24);
  const [reason, setReason] = useState("");

  const handleBlock = () => {
    if (!userData || (!permanent && (hours <= 0 || hours > 720))) return;
    blockUser(
      {
        userId: userData._id,
        hours: permanent ? undefined : hours,
        permanent: permanent || undefined,
        reason: reason.trim() || undefined,
      },
      {
        onSuccess: () => {
          setBlockOpen(false);
          setReason("");
        },
      },
    );
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-amber-100 text-amber-900";
      case "car_owner":
        return "bg-blue-100 text-blue-900";
      case "user":
        return "bg-green-100 text-green-900";
      default:
        return "bg-gray-100 text-gray-900";
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "admin":
        return "Admin";
      case "car_owner":
        return "Car Owner";
      case "user":
        return "User";
      default:
        return role;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-4 md:p-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/users")}
            className="text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={20} />
          </Button>
          <Skeleton className="h-8 w-48" />
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4 md:p-8">
          <div className="space-y-6">
            {[...Array(6)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-6 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="flex flex-col gap-6 p-4 md:p-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/users")}
          className="text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={20} />
        </Button>
        <div className="bg-white rounded-lg border border-gray-200 p-4 md:p-8 text-center">
          <p className="text-gray-500">User not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/users")}
          className="text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-gray-900">
          User Details
        </h1>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 md:p-8">
        <div className="space-y-6">
          {/* Profile photo */}
          <div className="flex items-center gap-4">
            {userData.avatar ? (
              <a href={userData.avatar} target="_blank" rel="noopener noreferrer">
                <img
                  src={userData.avatar}
                  alt={userData.name}
                  className="h-20 w-20 rounded-full border border-gray-200 object-cover"
                />
              </a>
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-500 text-2xl font-bold text-gray-950">
                {userData.name?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            {userData.gender && (
              <span className="text-sm capitalize text-gray-600">
                {userData.gender}
              </span>
            )}
          </div>

          {/* Name and Email Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Name
              </p>
              <p className="text-lg font-medium text-gray-900">
                {userData.name}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Email
              </p>
              <p className="text-lg font-medium text-gray-900">
                {userData.email}
              </p>
            </div>
          </div>

          {/* Phone and Role Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Phone Number
              </p>
              <p className="text-lg font-medium text-gray-900">
                {userData.phoneNumber || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Role
              </p>
              <Badge
                className={`${getRoleBadgeColor(userData.role)} text-xs font-semibold`}
              >
                {getRoleLabel(userData.role)}
              </Badge>
            </div>
          </div>

          {/* Verification Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Verification Status
              </p>
              <Badge
                variant="outline"
                className={
                  userData.isVerified
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-red-50 text-red-700 border-red-200"
                }
              >
                {userData.isVerified ? "Verified" : "Unverified"}
              </Badge>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Car Owner
              </p>
              <Badge
                variant="outline"
                className={
                  userData.isCarOwner
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-gray-50 text-gray-700 border-gray-200"
                }
              >
                {userData.isCarOwner ? "Yes" : "No"}
              </Badge>
            </div>
          </div>

          {/* Join Date */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Join Date
            </p>
            <p className="text-lg font-medium text-gray-900">
              {userData.createdAt
                ? new Date(userData.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "-"}
            </p>
          </div>

          {/* Address (app er Profile theke) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Present Address
              </p>
              <p className="text-base font-medium text-gray-900">
                {formatAddress(userData.presentAddress)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                Permanent Address
              </p>
              <p className="text-base font-medium text-gray-900">
                {formatAddress(userData.permanentAddress)}
              </p>
            </div>
          </div>

          {/* NID */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
              NID Number
            </p>
            <p className="text-lg font-medium text-gray-900">
              {userData.nidNumber || "-"}
            </p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PhotoBox src={userData.nidFrontPhoto} label="NID Front" />
              <PhotoBox src={userData.nidBackPhoto} label="NID Back" />
            </div>
          </div>

          {/* Account status: block / unblock */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Account Status
            </p>
            {userData.activityBlockedUntil &&
            new Date(userData.activityBlockedUntil) > new Date() ? (
              <div className="flex flex-wrap items-center gap-3">
                <Badge
                  variant="outline"
                  className="bg-red-50 text-red-700 border-red-200"
                >
                  {isPermanentBlock(userData.activityBlockedUntil)
                    ? "Blocked until unblocked"
                    : `Blocked until ${new Date(
                        userData.activityBlockedUntil,
                      ).toLocaleString("en-GB", {
                        timeZone: "Asia/Dhaka",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}`}
                </Badge>
                {userData.activityBlockReason && (
                  <span className="text-sm text-gray-600">
                    Reason: {userData.activityBlockReason}
                  </span>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => unblockUser(userData._id)}
                  disabled={isUnblocking}
                >
                  {isUnblocking ? "Unblocking..." : "Unblock"}
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Badge
                  variant="outline"
                  className="bg-green-50 text-green-700 border-green-200"
                >
                  Active
                </Badge>
                {userData._id !== me?._id && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setBlockOpen(true)}
                  >
                    Block User
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* ID */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
              User ID
            </p>
            <p className="text-sm font-mono text-gray-600 break-all">
              {userData._id}
            </p>
          </div>
        </div>
      </div>

      {/* Block dialog */}
      <Dialog open={blockOpen} onOpenChange={(v) => !v && setBlockOpen(false)}>
        <DialogContent className="sm:max-w-md fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <DialogHeader>
            <DialogTitle>Block {userData.name}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-sm text-gray-500">
              The user will not be able to book, post or bid in the app until
              the block ends.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={permanent ? "outline" : "default"}
                onClick={() => setPermanent(false)}
                disabled={isBlocking}
              >
                For some hours
              </Button>
              <Button
                type="button"
                size="sm"
                variant={permanent ? "default" : "outline"}
                onClick={() => setPermanent(true)}
                disabled={isBlocking}
              >
                Until unblocked
              </Button>
            </div>
            {!permanent && (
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
            )}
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
              onClick={() => setBlockOpen(false)}
              disabled={isBlocking}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleBlock}
              disabled={isBlocking || (!permanent && (hours <= 0 || hours > 720))}
            >
              {isBlocking ? "Blocking..." : "Block"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
