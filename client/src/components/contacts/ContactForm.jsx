import { Link } from "react-router-dom";
import Input from "../Input";
import Select from "../Select";
import { Card, FormActions, FormSection, Textarea } from "../ui";

/** Shared form body for Add Contact and Edit Contact. */
export default function ContactForm({ register, errors, isSubmitting, onSubmit, submitLabel }) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <div className="space-y-8">
          <FormSection title="Basic information">
            <Input label="Contact name" name="name" required register={register} errors={errors} />
            <Select
              label="Contact type"
              name="contactType"
              options={["Vendor", "Client", "Contractor"]}
              register={register}
              errors={errors}
              required
            />
            <Input label="Phone number" name="phone" required register={register} errors={errors} />
            <Input label="Email address" name="email" type="email" register={register} errors={errors} />
          </FormSection>

          <FormSection title="Tax & identity" columns={3}>
            <Input label="GSTIN" name="gstin" placeholder="15-character GSTIN" register={register} errors={errors} />
            <Input label="PAN" name="pan" placeholder="ABCDE1234F" register={register} errors={errors} />
            <Input label="Aadhaar" name="aadhaar" placeholder="12-digit number" register={register} errors={errors} />
          </FormSection>

          <FormSection title="Address & notes">
            <Textarea
              label="Address"
              name="address"
              required
              placeholder="Complete address"
              register={register}
              rules={{ required: "Address is required" }}
              errors={errors}
            />
            <Textarea label="Notes" name="notes" placeholder="Any extra information" register={register} />
          </FormSection>

          <FormActions>
            <Link to="/contacts" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              {isSubmitting ? "Saving…" : submitLabel}
            </button>
          </FormActions>
        </div>
      </Card>
    </form>
  );
}
