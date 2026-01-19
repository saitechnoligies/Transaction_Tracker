import React from "react";
import { Outlet } from "react-router-dom";
import { UserButton } from "@clerk/clerk-react";
import Sidebar from "../components/Sidebar";
function RootLayout() {
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 bg-gray-100 overflow-y-auto">
        {/* Top bar */}
        <div className="flex justify-end items-center px-6 py-3 bg-white shadow sticky top-0 z-10">
          <UserButton afterSignOutUrl="/sign-in" />
        </div>

        {/* Page content */}
        <div className="p-4">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default RootLayout;
