import { Link } from "react-router-dom";
import Input from "../Input";
import { Card, FormActions, FormSection } from "../ui";

const UNIT_SUGGESTIONS = ["nos", "piece", "bag", "kg", "tonne", "litre", "meter", "sqft", "sqm", "cum", "box", "load"];

/** Shared form body for Add Item and Edit Item. */
export default function ItemForm({ register, errors, isSubmitting, onSubmit, submitLabel, cancelTo }) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <div className="space-y-8">
          <FormSection title="Item">
            <Input label="Item name" name="itemName" required register={register} errors={errors} />
            <Input label="Item code" name="itemCode" placeholder="Optional" register={register} errors={errors} />
            <div>
              <Input
                label="Unit"
                name="unit"
                required
                placeholder="e.g. bag, kg, nos"
                register={register}
                errors={errors}
                list="unit-suggestions"
              />
              <datalist id="unit-suggestions">
                {UNIT_SUGGESTIONS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
          </FormSection>

          <FormSection title="Pricing" columns={3}>
            <Input label="Price (₹)" name="price" type="number" required register={register} errors={errors} />
            <Input label="Tax (%)" name="taxPercentage" type="number" placeholder="0" register={register} errors={errors} />
            <Input label="Discount (₹)" name="discount" type="number" placeholder="0" register={register} errors={errors} />
          </FormSection>

          <FormActions>
            <Link to={cancelTo} className="btn btn-secondary">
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
