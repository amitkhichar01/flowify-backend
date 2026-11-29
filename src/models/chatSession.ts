import { Schema, model, type Types, type InferSchemaType } from "mongoose";

const chatSessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

export type ChatSession = InferSchemaType<typeof chatSessionSchema> & {
  userId: Types.ObjectId;
};
export const ChatSessionModel = model("ChatSession", chatSessionSchema);
