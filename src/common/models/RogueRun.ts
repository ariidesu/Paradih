import { Document, Schema, model, InferSchemaType } from "mongoose";

const RogueRunSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        rulesetId: { type: String, required: true },
        mode: { type: String, required: true },
        difficulty: { type: Number, required: true },
        party: { type: [Schema.Types.Mixed], required: true, default: [] },
        runStatus: { type: String, enum: ["active", "finished"], required: true, default: "active" },
        san: { type: Number, required: true },
        maxSan: { type: Number, required: true },
        totalScore: { type: Number, required: true, default: 0 },
        currentNodeIndex: { type: Number, required: true, default: 1 },
        currentNodeId: { type: String },
        lastClosedNodeId: { type: String },
        completedNodeCount: { type: Number, required: true, default: 0 },
        outcome: { type: String },
        nodeMap: { type: [Schema.Types.Mixed], required: true, default: [] },
        deck: { type: [Schema.Types.Mixed], required: true, default: [] },
        globalBuffs: { type: [Schema.Types.Mixed], required: true, default: [] },
        activeNode: { type: Schema.Types.Mixed, default: null },
        nodes: { type: [Schema.Types.Mixed], required: true, default: [] },
        lastNodeResult: { type: Schema.Types.Mixed, default: null },
        finalResult: { type: Schema.Types.Mixed, default: null },
        usedChartIds: { type: [String], required: true, default: [] },
    },
    { timestamps: true },
);

RogueRunSchema.index({ userId: 1, runStatus: 1 });

export type RogueRunDoc = InferSchemaType<typeof RogueRunSchema> & Document;
export default model("RogueRun", RogueRunSchema);
