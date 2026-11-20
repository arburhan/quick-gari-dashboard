// pages/DriverPayouts.tsx
import PaginationComponent from "@/components/common/Pagination";
import {
  roundTk,
  useCompleteDriverPayout,
  useGetDueChargeDrivers,
  useGetPendingDriverPayouts,
  useNotifyDueChargeDrivers,
  type DriverPayout,
  type GetDriverPayoutsParams,
  type PayoutType,
} from "@/hooks/driver-payout/useDriverPayouts";

import { useState } from "react";

type PayoutTab = "rides" | "returns" | "shareVehicleBookings";
type ActiveTab = PayoutTab | "cashDue";

export default function DriverPayouts() {
  const [params, setParams] = useState<GetDriverPayoutsParams>({
    page: 1,
    limit: 10,
    sortOrder: "desc",
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>("rides");
  const [completingId, setCompletingId] = useState<string | null>(null);
  // "all" = Notify All button, otherwise driver id
  const [notifyingId, setNotifyingId] = useState<string | null>(null);

  const { data, isLoading } = useGetPendingDriverPayouts(params);
  const { mutate: completePayout } = useCompleteDriverPayout();
  const { data: dueDrivers = [], isLoading: isDueLoading } =
    useGetDueChargeDrivers();
  const { mutate: notifyDue } = useNotifyDueChargeDrivers();

  const tabTypeMap: Record<PayoutTab, PayoutType> = {
    rides: "ride",
    returns: "return",
    shareVehicleBookings: "shareVehicleBooking",
  };

  const tabLabels: Record<ActiveTab, string> = {
    rides: "Rides",
    returns: "Returns",
    shareVehicleBookings: "Share Vehicle Bookings",
    cashDue: "Cash Due",
  };

  const isCashDueTab = activeTab === "cashDue";
  const unpaidDueCount = dueDrivers.filter((d) => !d.isPending).length;
  const totalDue = dueDrivers.reduce((sum, d) => sum + d.total, 0);

  const handleComplete = (id: string) => {
    if (isCashDueTab) return;
    setCompletingId(id);
    completePayout(
      { id, type: tabTypeMap[activeTab] },
      {
        onSuccess: () => setCompletingId(null),
        onError: () => setCompletingId(null),
      },
    );
  };

  const handleNotify = (driverId?: string) => {
    setNotifyingId(driverId ?? "all");
    notifyDue(driverId, { onSettled: () => setNotifyingId(null) });
  };

  const handlePageChange = (newPage: number) => {
    setParams({ ...params, page: newPage });
  };

  const handleLimitChange = (limit: number) => {
    setParams({ ...params, limit, page: 1 });
  };

  const activeData = isCashDueTab
    ? []
    : (data?.data?.result?.[activeTab] ?? []);
  const activeMeta = isCashDueTab ? undefined : data?.data?.meta?.[activeTab];

  const paginationData = activeMeta ?? {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  };

  const getPassengerOrUser = (item: DriverPayout) =>
    item.user ?? item.passenger ?? null;

  // Share vehicle booking e driver = shareVehicle.carOwner
  const getDriver = (item: DriverPayout) =>
    item.driver ?? item.shareVehicle?.carOwner ?? null;

  const getLocation = (item: DriverPayout) =>
    item.startLocation
      ? `${item.startLocation} → ${item.endLocation}`
      : `${item.pickupStop} → ${item.dropStop}`;

  // Share vehicle e passenger totalPrice (fare + charge) dey
  const getFare = (item: DriverPayout) =>
    roundTk(item.fare ?? item.totalPrice ?? item.totalFare ?? 0);

  const getTabCount = (tab: ActiveTab) =>
    tab === "cashDue" ? dueDrivers.length : data?.data?.meta?.[tab]?.total;

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div>
        <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-gray-900">
          Driver Payouts
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage and complete pending driver payouts
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 overflow-x-auto">
        {(Object.keys(tabLabels) as ActiveTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setParams({ ...params, page: 1 });
            }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {tabLabels[tab]}
            {getTabCount(tab) !== undefined && (
              <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                {getTabCount(tab)}
              </span>
            )}
          </button>
        ))}
      </div>

      {isCashDueTab ? (
        <>
          {/* Cash Due summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4">
            <div>
              <p className="text-sm text-gray-500">
                Drivers who received cash but have not paid the service charge
              </p>
              <p className="text-lg font-semibold text-gray-900 mt-0.5">
                Total due: ৳{totalDue.toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => handleNotify()}
              disabled={unpaidDueCount === 0 || notifyingId !== null}
              className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-gray-950 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {notifyingId === "all"
                ? "Sending..."
                : `Notify All (${unpaidDueCount})`}
            </button>
          </div>

          <div className="rounded-lg border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 text-left whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3 font-medium">Driver</th>
                  <th className="px-4 py-3 font-medium">Cash Trips</th>
                  <th className="px-4 py-3 font-medium">Due Charge</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isDueLoading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-gray-400"
                    >
                      Loading...
                    </td>
                  </tr>
                ) : dueDrivers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-gray-400"
                    >
                      No drivers with due charge
                    </td>
                  </tr>
                ) : (
                  dueDrivers.map((d) => (
                    <tr key={d.driver._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">
                          {d.driver.name ?? "—"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {d.driver.phoneNumber}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{d.trips}</td>
                      <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                        ৳{d.total.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {d.isPending ? (
                          <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                            Paid, awaiting approval
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                            Unpaid
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleNotify(d.driver._id)}
                          disabled={d.isPending || notifyingId !== null}
                          className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                          {notifyingId === d.driver._id
                            ? "Sending..."
                            : "Send Reminder"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          {/* Table */}
          <div className="rounded-lg border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 text-left whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3 font-medium">Driver</th>
                  <th className="px-4 py-3 font-medium">Passenger</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Fare</th>
                  <th className="px-4 py-3 font-medium">Service Charge</th>
                  <th className="px-4 py-3 font-medium">Driver Gets</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-gray-400"
                    >
                      Loading...
                    </td>
                  </tr>
                ) : activeData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-gray-400"
                    >
                      No pending payouts
                    </td>
                  </tr>
                ) : (
                  activeData.map((item) => {
                    const passengerOrUser = getPassengerOrUser(item);
                    const driver = getDriver(item);
                    return (
                      <tr key={item._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">
                            {driver?.name ?? "—"}
                          </div>
                          <div className="text-xs text-gray-500">
                            {driver?.phoneNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">
                            {passengerOrUser?.name ?? "—"}
                          </div>
                          <div className="text-xs text-gray-500">
                            {passengerOrUser?.phoneNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-700 min-w-40">
                          {getLocation(item)}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          ৳{getFare(item)}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          ৳{item.serviceCharge ?? 0}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          ৳{roundTk(getFare(item) - (item.serviceCharge ?? 0))}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleComplete(item._id)}
                            disabled={completingId === item._id}
                            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                          >
                            {completingId === item._id
                              ? "Processing..."
                              : "Mark as Paid"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <PaginationComponent
            page={paginationData.page}
            totalPages={paginationData.totalPages}
            limit={paginationData.limit}
            total={paginationData.total}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            isLoading={isLoading}
          />
        </>
      )}
    </div>
  );
}
