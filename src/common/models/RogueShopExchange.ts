import { Document, Schema, model, InferSchemaType } from "mongoose";

const RogueShopExchangeSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        requestId: { type: String, required: true },
        productId: { type: String, required: true },
        catalogVersion: { type: String, required: true },
        reward: {
            type: new Schema(
                {
                    type: { type: String, required: true },
                    item_id: { type: String, required: true },
                    amount: { type: Number, required: true },
                },
                { _id: false },
            ),
            required: true,
        },
        pointsSpent: { type: Number, required: true },
        pointBalance: { type: Number, required: true },
        exchangedCount: { type: Number, required: true },
        remainingCount: { type: Number, required: true },
        exchangedAt: { type: Number, required: true },
    },
    { timestamps: true },
);

RogueShopExchangeSchema.index({ userId: 1, requestId: 1 }, { unique: true });

export type RogueShopExchangeDoc = InferSchemaType<typeof RogueShopExchangeSchema> & Document;
export default model("RogueShopExchange", RogueShopExchangeSchema);
