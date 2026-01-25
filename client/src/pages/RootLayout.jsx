import React from "react";
import { Outlet } from "react-router-dom";
import { UserButton } from "@clerk/clerk-react";
import Sidebar from "../components/Sidebar";

function RootLayout() {
  return (
    <div className="flex h-screen bg-gray-50">

      <Sidebar />

      <main className="flex-1 flex flex-col overflow-hidden">

        {/* Topbar */}
        <div className="flex justify-end items-center px-6 py-4 bg-white border-b border-gray-200">
          <UserButton afterSignOutUrl="/sign-in" />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </div>

      </main>
    </div>
  );
}

export default RootLayout;
