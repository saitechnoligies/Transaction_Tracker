import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Plus } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Amount, EmptyState, PageHeader, TableSkeleton } from "../ui";
import ListToolbar from "../ListToolbar";
import RowActions from "../RowActions";

function ItemList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    axiosInstance
      .get("/item")
      .then((res) => setItems(res.data))
      .catch(() => toast.error("Failed to load items"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => [i.itemName, i.itemCode, i.unit].some((v) => v?.toLowerCase().includes(q)));
  }, [items, search]);

  const deleteItem = async (id) => {
    if (!window.confirm("Delete this item?")) return;
    try {
      await axiosInstance.delete(`/item/${id}`);
      setItems((prev) => prev.filter((i) => i._id !== id));
      toast.success("Item deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete item");
    }
  };

  const addButton = (
    <Link to="/items/new" className="btn btn-primary">
      <Plus className="h-4 w-4" /> Add item
    </Link>
  );

  return (
    <div className="page">
      <PageHeader title="Items" description="Materials and services with default price and tax" actions={addButton} />

      <div className="card overflow-hidden">
        <ListToolbar
          search={search}
          onSearch={setSearch}
          placeholder="Search name, code, unit…"
          count={loading ? undefined : filtered.length}
        />

        {loading ? (
          <TableSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title={items.length ? "No matching items" : "No items yet"}
            description={items.length ? "Try a different search." : "Add items to pick them quickly in debits."}
            action={items.length ? null : addButton}
          />
        ) : (
          <>
            {/* Phone */}
            <ul className="divide-y divide-gray-100 sm:hidden dark:divide-gray-800">
              {filtered.map((item) => (
                <li key={item._id} className="flex items-center justify-between gap-3 p-4">
                  <Link to={`/items/${item._id}`} className="min-w-0">
                    <p className="truncate font-medium text-gray-900 dark:text-gray-100">{item.itemName}</p>
                    <p className="muted mt-0.5 text-xs">
                      <Amount value={item.price} /> / {item.unit} · {item.taxPercentage ?? 0}% tax
                    </p>
                  </Link>
                  <RowActions editTo={`/items/${item._id}/edit`} onDelete={() => deleteItem(item._id)} />
                </li>
              ))}
            </ul>

            {/* Desktop */}
            <div className="table-wrap hidden sm:block">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Unit</th>
                    <th className="num">Price</th>
                    <th className="num">Tax</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <Link to={`/items/${item._id}`} className="font-medium text-gray-900 hover:text-blue-600 dark:text-gray-100">
                          {item.itemName}
                        </Link>
                        {item.itemCode && <p className="muted mt-0.5 text-xs">{item.itemCode}</p>}
                      </td>
                      <td>{item.unit}</td>
                      <td className="num font-medium">
                        <Amount value={item.price} />
                      </td>
                      <td className="num">{item.taxPercentage ?? 0}%</td>
                      <td>
                        <RowActions
                          viewTo={`/items/${item._id}`}
                          editTo={`/items/${item._id}/edit`}
                          onDelete={() => deleteItem(item._id)}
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

export default ItemList;
