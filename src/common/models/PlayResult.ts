import { Schema, model, InferSchemaType, Document, GetLeanResultType } from "mongoose";

const PlayResultSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        chartId: { type: String, required: true },

        score: { type: Number, required: true },
        grade: { type: Number, required: true },
        combo: { type: Number, required: true },
        maxCombo: { type: Number, required: true },
        rating: { type: Number, required: true },
        counted: { type: Boolean, default: true },
        stats: {
            type: new Schema(
                {
                    decrypted: { type: Number, required: true },
                    decrypted_plus: { type: Number, required: true },
                    received: { type: Number, required: true },
                    lost: { type: Number, required: true },
                },
                { _id: false }
            ),
            required: true,
            default: {},
        },
    },
    { timestamps: true }
);
PlayResultSchema.index({ userId: 1, chartId: 1 });
PlayResultSchema.index({ userId: 1, createdAt: -1 });
PlayResultSchema.index({ chartId: 1, score: -1, createdAt: 1 });

type PlayResult = InferSchemaType<typeof PlayResultSchema>;
export type PlayResultDoc = PlayResult & Document;
export type PlayResultLean = GetLeanResultType<PlayResult, PlayResult, unknown>;
export default model("PlayResult", PlayResultSchema);
