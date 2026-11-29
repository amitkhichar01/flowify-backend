import { Schema, model, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    visitorId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    memory: {
      type: String,
    },
  },
  { timestamps: true }
);

export type User = InferSchemaType<typeof userSchema>;
export const UserModel = model("User", userSchema);
