import mongoose from "mongoose";

const AnalysisRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invoice_number: { type: String, required: true },
    supplier_name: { type: String, default: "" },
    supplier_gstin: { type: String, default: "" },
    invoice_date: { type: String, required: true },
    invoice_type: { type: String, default: "B2B" },
    grand_total: { type: Number, required: true },
    total_gst: { type: Number, required: true },
    eligible_itc: { type: Number, required: true },
    blocked_itc: { type: Number, required: true },
    pending_itc: { type: Number, required: true },
    itc_status: { type: String, required: true },
    flag_errors: { type: Number, default: 0 },
    flag_warnings: { type: Number, default: 0 },
    reverse_charge: { type: Boolean, default: false },
    processed_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.models.AnalysisRecord || mongoose.model("AnalysisRecord", AnalysisRecordSchema);
