import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Badge, EmptyState, PageHeader, TableSkeleton } from "../ui";
import ListToolbar from "../ListToolbar";
import RowActions from "../RowActions";

const TYPE_TONE = { Vendor: "blue", Client: "green", Contractor: "purple" };

function ContactList() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    axiosInstance
      .get("/contact")
      .then((res) => setContacts(res.data))
      .catch(() => toast.error("Failed to load contacts"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) =>
      [c.name, c.phone, c.email, c.contactType].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [contacts, search]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this contact?")) return;
    try {
      await axiosInstance.delete(`/contact/${id}`);
      setContacts((prev) => prev.filter((c) => c._id !== id));
      toast.success("Contact deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete contact");
    }
  };

  const addButton = (
    <Link to="/contacts/new" className="btn btn-primary">
      <Plus className="h-4 w-4" /> Add contact
    </Link>
  );

  return (
    <div className="page">
      <PageHeader title="Contacts" description="Vendors, clients and contractors" actions={addButton} />

      <div className="card overflow-hidden">
        <ListToolbar
          search={search}
          onSearch={setSearch}
          placeholder="Search name, phone, email…"
          count={loading ? undefined : filtered.length}
        />

        {loading ? (
          <TableSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title={contacts.length ? "No matching contacts" : "No contacts yet"}
            description={contacts.length ? "Try a different search." : "Add your first vendor or client."}
            action={contacts.length ? null : addButton}
          />
        ) : (
          <>
            {/* Phone */}
            <ul className="divide-y divide-gray-100 sm:hidden dark:divide-gray-800">
              {filtered.map((c) => (
                <li key={c._id} className="flex items-start justify-between gap-3 p-4">
                  <Link to={`/contacts/${c._id}`} className="min-w-0">
                    <p className="truncate font-medium text-gray-900 dark:text-gray-100">{c.name}</p>
                    <p className="muted mt-0.5 text-xs">{c.phone}</p>
                    <div className="mt-2">
                      <Badge tone={TYPE_TONE[c.contactType]}>{c.contactType}</Badge>
                    </div>
                  </Link>
                  <RowActions editTo={`/contacts/${c._id}/edit`} onDelete={() => handleDelete(c._id)} />
                </li>
              ))}
            </ul>

            {/* Desktop */}
            <div className="table-wrap hidden sm:block">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <Link to={`/contacts/${c._id}`} className="font-medium text-gray-900 hover:text-blue-600 dark:text-gray-100">
                          {c.name}
                        </Link>
                      </td>
                      <td>
                        <Badge tone={TYPE_TONE[c.contactType]}>{c.contactType}</Badge>
                      </td>
                      <td className="tabular-nums">{c.phone}</td>
                      <td className="muted">{c.email || "—"}</td>
                      <td>
                        <RowActions
                          viewTo={`/contacts/${c._id}`}
                          editTo={`/contacts/${c._id}/edit`}
                          onDelete={() => handleDelete(c._id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ContactList;
