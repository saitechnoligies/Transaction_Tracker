import "./App.css";
import { lazy } from "react";
import { useInitUser } from "./hooks/useInitUser";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import RootLayout from "./pages/RootLayout";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";
import useAxiosAuth from "./hooks/useAxiosAuth";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./components/ProtectedRoute";

// Screens load on demand, so heavy report libraries (PDF, Excel, charts)
// are only downloaded when a screen that uses them is opened.
const DashBoard = lazy(() => import("./components/DashBoard"));
const AddContact = lazy(() => import("./components/contacts/AddContact"));
const ContactList = lazy(() => import("./components/contacts/ContactList"));
const ViewContact = lazy(() => import("./components/contacts/ViewContact"));
const EditContact = lazy(() => import("./components/contacts/EditContact"));
const TenderList = lazy(() => import("./components/tenders/TenderList"));
const AddTender = lazy(() => import("./components/tenders/AddTender"));
const ViewTender = lazy(() => import("./components/tenders/ViewTender"));
const EditTender = lazy(() => import("./components/tenders/EditTender"));
const ItemList = lazy(() => import("./components/items/ItemList"));
const AddItem = lazy(() => import("./components/items/AddItem"));
const ViewItem = lazy(() => import("./components/items/ViewItem"));
const EditItem = lazy(() => import("./components/items/EditItem"));
const DebitTransactionList = lazy(() => import("./components/debits/DebitTransactionList"));
const AddDebitTransaction = lazy(() => import("./components/debits/AddDebitTransaction"));
const ViewDebitTransaction = lazy(() => import("./components/debits/ViewDebitTransaction"));
const ViewCreditTransaction = lazy(() => import("./components/credits/ViewCreditTransaction"));
const CreditTransactionList = lazy(() => import("./components/credits/CreditTransactionList"));
const VendorLedger = lazy(() => import("./components/VendorLedger"));
const ProjectLedger = lazy(() => import("./components/ProjectLedger"));
const EditDebitTransaction = lazy(() => import("./components/debits/EditDebitTransaction"));
const VendorPayment = lazy(() => import("./components/credits/VendorPayment"));
const EditCredit = lazy(() => import("./components/credits/EditCredit"));

function App() {
  const axiosReady = useAxiosAuth();
  useInitUser(axiosReady);

  if (!axiosReady) {
    return null;
  }



  
  const browserRouterObj = createBrowserRouter([
    {
      path: "",
      element: (
        <ProtectedRoute>
          <RootLayout />
        </ProtectedRoute>
      ),
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        {
          path: "/dashboard",
          element: <DashBoard />,
        },

        { path: "contacts", element: <ContactList /> },
        { path: "contacts/new", element: <AddContact /> },
        { path: "contacts/:id", element: <ViewContact /> },
        { path: "contacts/:id/edit", element: <EditContact /> },
        { path: "tenders", element: <TenderList /> },
        { path: "tenders/new", element: <AddTender /> },
        { path: "tenders/:id", element: <ViewTender /> },
        { path: "tenders/:id/edit", element: <EditTender /> },

        { path: "items", element: <ItemList /> },
        { path: "items/new", element: <AddItem /> },
        { path: "items/:id", element: <ViewItem /> },
        { path: "items/:id/edit", element: <EditItem /> },
        { path: "transactions/debit", element: <DebitTransactionList /> },
        { path: "transactions/debit/new", element: <AddDebitTransaction /> },
        { path: "transactions/debit/:id", element: <ViewDebitTransaction /> },
                { path: "transactions/debit/edit/:id", element: <EditDebitTransaction /> },

        { path: "transactions/credit", element: <VendorPayment /> },
        { path: "transactions/credit/edit/:id", element: <EditCredit /> },

        { path: "transactions/credit/pay", element: <Navigate to="/transactions/credit" replace /> },
        {
          path: "transactions/credit/list",
          element: <CreditTransactionList />,
        },
        { path: "transactions/credit/:id", element: <ViewCreditTransaction /> },

        {
          path: "/reports/vendor-ledger",
          element: <VendorLedger />,
        },
        {
          path: "/reports/project-ledger",
          element: <ProjectLedger />,
        },
      ],
    },
    {
      path: "/sign-in",
      element: <SignInPage />,
    },
    {
      path: "/sign-up",
      element: <SignUpPage />,
    },
  ]);
  return (
    <div>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          className:
            "!text-sm !rounded-lg !shadow-lg dark:!bg-gray-800 dark:!text-gray-100",
        }}
      />

      <RouterProvider router={browserRouterObj} />
    </div>
  );
}

export default App;
