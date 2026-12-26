import { Document, Schema, model, InferSchemaType } from "mongoose";

const OwnedItemSchema = new Schema(
    {
        id: { type: String, required: true },
        acquiredAt: { type: Date, default: Date.now },
        new: { type: Boolean, default: true },
    },
    { _id: false },
);

const RankResultSchema = new Schema(
    {
        id: { type: String, required: true },
        clearState: { type: Number, required: true },
        fcAdState: { type: Number, required: true },
        totalScore: { type: Number, required: true },
        passedStars: { type: Number, required: true },
        maxViewChartCount: { type: Number, required: true },
        claimedRewards: [{ type: String }],
    },
    { _id: false },
);

const UserSchema = new Schema(
    {
        username: { type: String, default: "" },
        usernameCode: { type: Number, required: true },
        hasSetUsername: { type: Boolean, default: true },
        email: { type: String, required: true, unique: true },
        passwordHash: { type: String, required: true },

        rating: { type: Number, default: 0 },
        battleRating: { type: Number, default: 0 },
        eco: {
            type: new Schema(
                {
                    ac: { type: Number, default: 0 },
                    dp: { type: Number, default: 0 },
                    navi: { type: Number, default: 0 },
                },
                { _id: false },
            ),
            required: true,
            default: {},
        },
        style: {
            type: new Schema(
                {
                    title: { type: String, default: "NWelcomeBack" },
                    background: { type: String, default: "BGDefault" },
                },
                { _id: false },
            ),
            required: true,
            default: {},
        },
        owned: {
            type: new Schema(
                {
                    titles: [OwnedItemSchema],
                    backgrounds: [OwnedItemSchema],
                    purchases: [OwnedItemSchema],
                },
                { _id: false },
            ),
            required: true,
            default: { titles: [], backgrounds: [ { id: "BGDefault", acquiredAt: new Date(), new: false } ], purchases: [] },
        },
        mailsRead: [{ type: String }],
        mailsClaimed: [{ type: String }],
        mailsFavorite: [{ type: String }],
        mailsDeleted: [{ type: String }],
        announcementsRead: [{ type: String }],

        battleBanned: { type: Boolean, default: false },
        battleBanUntil: { type: Date, default: 0 },
        currentRankSession: { type: String, default: "" },
        ranksResult: [RankResultSchema],
        maxClearedCommonChallenge: { type: Number, default: 0 },
        
        prdOnline: { type: Boolean, default: false },
        prdOnlineTime: { type: Number, default: -1 },

        rogue: {
            type: new Schema(
                {
                    currentPlayId: { type: String },
                    endlessUnlocked: { type: Boolean, default: false },
                    pointBalance: { type: Number, default: 0 },
                    storyBestScore: { type: Number, default: 0 },
                    endlessBestScore: { type: Number, default: 0 },
                    shopExchanges: {
                        type: Map,
                        of: Number,
                        default: () => new Map(),
                    },
                },
                { _id: false },
            ),
            required: true,
            default: () => ({}),
        },
    },
    { timestamps: true },
);
UserSchema.index({ username: 1, usernameCode: 1 }, { unique: true });
UserSchema.index({ rating: -1 });

export type UserDoc = InferSchemaType<typeof UserSchema> & Document;
export default model("User", UserSchema);
