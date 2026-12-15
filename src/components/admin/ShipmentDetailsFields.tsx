import type { ShipmentContact } from "@/lib/shipment-booking";

export function ShipmentDetailsFields({
  sender,
  receiver,
  weight,
  fragile,
  onSender,
  onReceiver,
  onWeight,
  onFragile,
}: {
  sender: ShipmentContact;
  receiver: ShipmentContact;
  weight: string;
  fragile: string;
  onSender: (value: ShipmentContact) => void;
  onReceiver: (value: ShipmentContact) => void;
  onWeight: (value: string) => void;
  onFragile: (value: string) => void;
}) {
  return (
    <section className="adm-booking-details" aria-label="Shipment booking details">
      {[
        { title: "Sender", value: sender, update: onSender },
        { title: "Receiver", value: receiver, update: onReceiver },
      ].map(({ title, value, update }) => (
        <fieldset key={title} className="adm-contact-fields">
          <legend>{title} contact details</legend>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>{title} full name</span>
              <input
                required
                minLength={2}
                maxLength={100}
                value={value.name}
                onChange={(e) => update({ ...value, name: e.target.value })}
              />
            </label>
            <label className="adm-field">
              <span>{title} email</span>
              <input
                type="email"
                required
                maxLength={254}
                value={value.email}
                onChange={(e) => update({ ...value, email: e.target.value })}
              />
            </label>
            <label className="adm-field">
              <span>{title} phone</span>
              <input
                type="tel"
                required
                minLength={3}
                maxLength={50}
                value={value.phone}
                onChange={(e) => update({ ...value, phone: e.target.value })}
              />
            </label>
            <label className="adm-field">
              <span>{title} address</span>
              <input
                required
                minLength={5}
                maxLength={500}
                value={value.address}
                onChange={(e) => update({ ...value, address: e.target.value })}
              />
            </label>
          </div>
        </fieldset>
      ))}
      <div className="adm-form-grid">
        <label className="adm-field">
          <span>Package weight (kg)</span>
          <input
            type="number"
            required
            min="0.001"
            max="1000000"
            step="0.001"
            value={weight}
            onChange={(e) => onWeight(e.target.value)}
          />
        </label>
        <fieldset className="adm-fragile-fields">
          <legend>Is this package fragile?</legend>
          <label className="adm-check">
            <input
              type="radio"
              name="fragile"
              required
              value="yes"
              checked={fragile === "yes"}
              onChange={() => onFragile("yes")}
            />
            Fragile
          </label>
          <label className="adm-check">
            <input
              type="radio"
              name="fragile"
              required
              value="no"
              checked={fragile === "no"}
              onChange={() => onFragile("no")}
            />
            Not fragile
          </label>
        </fieldset>
      </div>
    </section>
  );
}
