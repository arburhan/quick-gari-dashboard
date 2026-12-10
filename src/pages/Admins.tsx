// pages/Admins.tsx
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
import { useAuth } from "@/hooks/auth";
import {
  useAddAdmin,
  useGetAdmins,
  useRemoveAdmin,
  type Admin,
} from "@/hooks/admins/useAdmins";
import { useState } from "react";

const formatDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        timeZone: "Asia/Dhaka",
        dateStyle: "medium",
      })
    : "—";

export default function Admins() {
  const { user } = useAuth();
  const { data: admins = [], isLoading } = useGetAdmins();
  const { mutate: addAdmin, isPending: isAdding } = useAddAdmin();
  const { mutate: removeAdmin, isPending: isRemoving } = useRemoveAdmin();

  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState("");
  // Remove confirm dialog
  const [removeTarget, setRemoveTarget] = useState<Admin | null>(null);

  const handleAdd = () => {
    if (!email.trim()) return;
    addAdmin(email.trim(), {
      onSuccess: () => {
        setAddOpen(false);
        setEmail("");
      },
    });
  };

  const handleRemove = () => {
    if (!removeTarget) return;
    removeAdmin(removeTarget._id, {
      onSuccess: () => setRemoveTarget(null),
    });
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-gray-900">
            Admins
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isLoading
              ? "Loading..."
              : `${admins.length} admin${admins.length === 1 ? "" : "s"} registered`}
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-gray-950 hover:bg-amber-600 transition-colors whitespace-nowrap"
        >
          Add Admin
        </button>
      </div>

      <div className="rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left whitespace-nowrap">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : (
              admins.map((admin) => {
                const isMe = admin._id === user?._id;
                return (
                  <tr key={admin._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                      {admin.name}
                      {isMe && (
                        <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          You
                        </span>
                      )}
                      {admin.isDefault && (
                        <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                          Default
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{admin.email}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {admin.phoneNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                      {formatDate(admin.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      {isMe || admin.isDefault ? (
                        <span className="text-gray-400">—</span>
                      ) : (
                        <button
                          onClick={() => setRemoveTarget(admin)}
                          className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add admin dialog */}
      <Dialog open={addOpen} onOpenChange={(v) => !v && setAddOpen(false)}>
        <DialogContent className="sm:max-w-md fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <DialogHeader>
            <DialogTitle>Add Admin</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-gray-500">
              The person must already have an account in the app. They will
              sign in to this dashboard with that email and password.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="adminEmail">Email</Label>
              <Input
                id="adminEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isAdding}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setAddOpen(false)}
              disabled={isAdding}
            >
              Cancel
            </Button>
            <Button onClick={handleAdd} disabled={isAdding || !email.trim()}>
              {isAdding ? "Adding..." : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove confirm dialog */}
      <Dialog
        open={!!removeTarget}
        onOpenChange={(v) => !v && setRemoveTarget(null)}
      >
        <DialogContent className="sm:max-w-md fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <DialogHeader>
            <DialogTitle>Remove {removeTarget?.name}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500 py-2">
            {removeTarget?.email} will lose access to this dashboard right
            away. Their app account will stay as it is.
          </p>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setRemoveTarget(null)}
              disabled={isRemoving}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRemove}
              disabled={isRemoving}
            >
              {isRemoving ? "Removing..." : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
