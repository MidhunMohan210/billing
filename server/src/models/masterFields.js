import mongoose from "mongoose";
import { phone, website } from "../validators/masterFields.js";
const normalized = (schema, required = false) => ({ type: String, required, default: required ? undefined : "",
  set: (v) => typeof v === "string" && schema.safeParse(v).success ? schema.parse(v) : v,
  validate: { validator: (v) => schema.safeParse(v).success, message: "Invalid field format" } });
export const phoneField = normalized(phone, true);
export const websiteField = normalized(website);
export const addressField = { type: new mongoose.Schema({
  line: { type: String, required: true, trim: true, maxlength: 200 },
  city: { type: String, required: true, trim: true, maxlength: 100 },
  state: { type: String, required: true, default: "kerala", enum: ["kerala"] },
  pincode: { type: String, required: true, trim: true, match: /^[1-9][0-9]{5}$/ },
  country: { type: String, required: true, default: "india", enum: ["india"] },
}, { _id: false }), required: true };
