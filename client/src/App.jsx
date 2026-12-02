import "./App.css";
import { useInitUser } from "./hooks/useInitUser";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import RootLayout from "./pages/RootLayout";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";
import useAxiosAuth from "./hooks/useAxiosAuth";
import DashBoard from "./components/DashBoard";
import AddContact from "./components/contacts/AddContact";
import ContactList from "./components/contacts/ContactList";
import ViewContact from "./components/contacts/ViewContact";
import EditContact from "./components/contacts/EditContact";
import TenderList from "./components/tenders/TenderList";
import AddTender from "./components/tenders/AddTender";
import ViewTender from "./components/tenders/ViewTender";
import EditTender from "./components/tenders/EditTender";
import ItemList from "./components/items/ItemList";
import AddItem from "./components/items/AddItem";
import ViewItem from "./components/items/ViewItem";
import EditItem from "./components/items/EditItem";
import DebitTransactionList from "./components/debits/DebitTransactionList";
import AddDebitTransaction from "./components/debits/AddDebitTransaction";
import ViewDebitTransaction from "./components/debits/ViewDebitTransaction";
import ViewCreditTransaction from "./components/credits/ViewCreditTransaction";
import CreditTransactionList from "./components/credits/CreditTransactionList";
import VendorLedger from "./components/VendorLedger";
import ProjectLedger from "./components/ProjectLedger";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./components/ProtectedRoute";
import EditDebitTransaction from "./components/debits/EditDebitTransaction";
import VendorPayment from "./components/credits/VendorPayment";
import EditCredit from "./components/credits/EditCredit";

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
