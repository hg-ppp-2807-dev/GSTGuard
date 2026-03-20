# GSTGuard

**GST Invoice ITC Compliance, Instantly.**

Upload any GST invoice → The system extracts every field → A deterministic CGST rule engine decides ITC eligibility → Result in under 10 seconds.

---

## Features

- **Instant Analysis** — Upload invoices and get immediate ITC compliance decisions.
- **Zero File Storage** — Invoices are processed securely in memory and never saved to disk.
- **Rule Engine** — Comprehensive checks against CGST/SGST/IGST rules including blocked credits, time limits, and math integrity.
- **Export & Reporting** — Maintain a history of your analyses and export them for your records.

---

## Security Architecture

- **Metadata Only** — The system only stores high-level invoice data (invoice number, supplier details, totals, ITC decision).
- **Magic-Byte Validation** — Secure file type validation before processing.
- **Rate Limiting** — Built-in limits for uploads and authentications to prevent abuse.
- **Local Processing** — All extraction happens securely on your local machine.

---

## License

Private / proprietary. Not for redistribution.
