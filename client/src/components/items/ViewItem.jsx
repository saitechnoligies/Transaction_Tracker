import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Amount, Card, DetailSkeleton, InfoGrid, InfoItem, PageHeader } from "../ui";

function ViewItem() {
  const { id } = useParams();
  const [item, setItem] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/item/${id}`)
      .then((res) => setItem(res.data))
      .catch(() => toast.error("Failed to load item"));
  }, [id]);

  if (!item) return <DetailSkeleton />;

  return (
    <div className="page-narrow">
      <PageHeader
        title={item.itemName}
        description={item.itemCode ? `Code ${item.itemCode}` : "Item details"}
        backTo="/items"
        actions={
          <Link to={`/items/${id}/edit`} className="btn btn-secondary">
            <Pencil className="h-4 w-4" /> Edit
          </Link>
        }
      />

      <Card title="Pricing">
        <InfoGrid columns={3}>
          <InfoItem label="Price" value={<Amount value={item.price} />} />
          <InfoItem label="Unit" value={item.unit} />
          <InfoItem label="Tax" value={`${item.taxPercentage ?? 0}%`} />
          <InfoItem label="Discount" value={<Amount value={item.discount ?? 0} />} />
        </InfoGrid>
      </Card>
    </div>
  );
}

export default ViewItem;
