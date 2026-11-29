import { Schema, model, type Types, type InferSchemaType } from "mongoose";

const metadataSchema = new Schema(
  {
    model: { type: String },
    inputTokens: { type: Number },
    outputTokens: { type: Number },
    sources: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const chatSchema = new Schema(
  {
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: "ChatSession",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    metadata: {
      type: metadataSchema,
      default: {},
    },
  },
  { timestamps: true }
);

export type Chat = InferSchemaType<typeof chatSchema> & {
  sessionId: Types.ObjectId;
  userId: Types.ObjectId;
};
export const ChatModel = model("Chat", chatSchema);
