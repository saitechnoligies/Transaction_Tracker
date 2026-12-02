import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Badge, Card, DetailSkeleton, InfoGrid, InfoItem, PageHeader } from "../ui";

function ViewContact() {
  const { id } = useParams();
  const [contact, setContact] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/contact/${id}`)
      .then((res) => setContact(res.data))
      .catch(() => toast.error("Failed to load contact"));
  }, [id]);

  if (!contact) return <DetailSkeleton />;

  return (
    <div className="page-narrow">
      <PageHeader
        title={contact.name}
        description={<Badge tone="blue">{contact.contactType}</Badge>}
        backTo="/contacts"
        actions={
          <Link to={`/contacts/${id}/edit`} className="btn btn-secondary">
            <Pencil className="h-4 w-4" /> Edit
          </Link>
        }
      />

      <Card title="Contact details">
        <InfoGrid>
          <InfoItem label="Phone" value={contact.phone} />
          <InfoItem label="Email" value={contact.email} />
          <InfoItem label="Address" value={contact.address} wide />
        </InfoGrid>
      </Card>

      <Card title="Tax & identity">
        <InfoGrid columns={3}>
          <InfoItem label="GSTIN" value={contact.gstin} />
          <InfoItem label="PAN" value={contact.pan} />
          <InfoItem label="Aadhaar" value={contact.aadhaar} />
        </InfoGrid>
      </Card>

      {contact.notes && (
        <Card title="Notes">
          <p className="whitespace-pre-line text-gray-700 dark:text-gray-300">{contact.notes}</p>
        </Card>
      )}
    </div>
  );
}

export default ViewContact;
