import { FastifyPluginAsync } from "fastify";
import { isPrdOnlineActive, playerCards } from "../playerCards";

function formatPlay(play: any) {
    return {
        submittedAt: play.createdAt instanceof Date ? play.createdAt.getTime() : Number(play.createdAt ?? 0),

        chartId: play.chartId,
        score: play.score,
        grade: play.grade,
        combo: play.combo,
        maxCombo: play.maxCombo,
        rating: play.rating,

        stats: {
            decrypted: play.stats.decrypted,
            decryptedPlus: play.stats.decrypted_plus,
            received: play.stats.received,
            lost: play.stats.lost,
        },
    };
}

function normalizeSongId(songId: string): string {
    return songId.startsWith("s/") ? songId : `s/${songId}`;
}

function normalizeChartId(chartId: string): string {
    return chartId.startsWith("s/") ? chartId : `s/${chartId}`;
}

const playRoutes: FastifyPluginAsync = async (app) => {
    const { formatStyle, getSaveInfo } = playerCards(app);

    app.get(
        "/query",
        { preHandler: app.authService.verifyApiKey },
        async (request, reply) => {
            const { query } = request;
            const { userId, songId, best, limit, offset, sort } = query as {
                userId: string;
                songId?: string;
                best?: string;
                limit?: string;
                offset?: string;
                sort?: string;
            };

            const isBest = best == "true" || best == "1";

            if (!userId) {
                reply.statusCode = 400;
                return { code: "INVALID_REQUEST", message: "User ID is required." };
            }

            const user = await app.userService.findById(userId);
            if (!user) {
                reply.statusCode = 404;
                return { code: "USER_NOT_FOUND", message: "User not found." };
            }

            const parsedLimit = limit !== undefined && limit !== "" ? Math.min(500, Math.max(1, Number(limit) || 0)) : undefined;
            const parsedOffset = offset !== undefined && offset !== "" ? Math.max(0, Number(offset) || 0) : 0;

            if (!isBest) {
                const filter: Record<string, unknown> = { userId: user._id };
                if (songId) {
                    const prefix = normalizeSongId(songId).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                    filter.chartId = new RegExp(`^${prefix}/`);
                }
                const sortSpec: Record<string, 1 | -1> = sort === "rating" ? { rating: -1, createdAt: -1 } : { createdAt: -1 };
                let cursor = app.models.PlayResult.find(filter).sort(sortSpec);
                if (parsedOffset > 0) cursor = cursor.skip(parsedOffset);
                if (parsedLimit !== undefined) cursor = cursor.limit(parsedLimit);
                const plays = await cursor.lean();
                return { code: "OK", data: plays.map(formatPlay) };
            }

            const plays = await app.playService.getBestPlays(user);
            let formattedData = (plays ?? []).map(formatPlay);
            if (songId) {
                const prefix = `${normalizeSongId(songId)}/`;
                formattedData = formattedData.filter((play) => play.chartId.startsWith(prefix));
            }
            if (sort === "recent") {
                formattedData.sort((a, b) => b.submittedAt - a.submittedAt);
            } else {
                formattedData.sort((a, b) => b.rating - a.rating || b.score - a.score);
            }
            if (parsedLimit !== undefined || parsedOffset > 0) {
                formattedData = formattedData.slice(parsedOffset, parsedLimit !== undefined ? parsedOffset + parsedLimit : undefined);
            }
            return { code: "OK", data: formattedData };
        },
    );

    app.get(
        "/b50",
        { preHandler: app.authService.verifyApiKey },
        async (request, reply) => {
            const { userId } = request.query as { userId?: string };
            if (!userId) {
                reply.statusCode = 400;
                return { code: "INVALID_REQUEST", message: "User ID is required." };
            }
            const user = await app.userService.findById(userId);
            if (!user) {
                reply.statusCode = 404;
                return { code: "USER_NOT_FOUND", message: "User not found." };
            }
            const { season, nonSeason } = await app.playService.getBestPlaysBySeason(user);
            const sortByRating = (a: any, b: any) => b.rating - a.rating || b.score - a.score;
            const now = season.filter((p) => p.chartId.split("/")[2] !== "chaotic").sort(sortByRating).slice(0, 15).map(formatPlay);
            const past = nonSeason.filter((p) => p.chartId.split("/")[2] !== "chaotic").sort(sortByRating).slice(0, 35).map(formatPlay);
            return { code: "OK", data: { rating: user.rating, now, past } };
        },
    );

    app.get(
        "/leaderboard",
        { preHandler: app.authService.verifyApiKey },
        async (request, reply) => {
            const q = request.query as { chartId?: string; songId?: string; difficulty?: string; limit?: string; offset?: string };
            let chartId = q.chartId;
            if (!chartId && q.songId && q.difficulty) {
                chartId = `${normalizeSongId(q.songId)}/${q.difficulty.toLowerCase()}`;
            }
            if (!chartId) {
                reply.statusCode = 400;
                return { code: "INVALID_REQUEST", message: "chartId (or songId and difficulty) is required." };
            }
            const normalizedChartId = normalizeChartId(chartId);
            const limit = Math.min(100, Math.max(1, Number(q.limit) || 50));
            const offset = Math.max(0, Number(q.offset) || 0);

            const [agg] = await app.models.PlayResult.aggregate([
                { $match: { chartId: normalizedChartId } },
                { $sort: { score: -1, createdAt: 1 } },
                { $group: { _id: "$userId", doc: { $first: "$$ROOT" } } },
                { $replaceRoot: { newRoot: "$doc" } },
                { $sort: { score: -1, createdAt: 1 } },
                {
                    $facet: {
                        meta: [{ $count: "total" }],
                        entries: [{ $skip: offset }, { $limit: limit }],
                    },
                },
            ]);

            const total = agg?.meta?.[0]?.total ?? 0;
            const docs = (agg?.entries ?? []) as any[];
            const users = docs.length
                ? await app.models.User.find({ _id: { $in: docs.map((d) => d.userId) } })
                      .select("_id username usernameCode rating style prdOnline prdOnlineTime")
                      .lean()
                : [];
            const userMap = new Map<string, any>(users.map((u) => [String(u._id), u]));
            const saveInfo = await getSaveInfo(users.map((u) => u._id));

            return {
                code: "OK",
                data: {
                    total,
                    entries: docs.map((doc, idx) => {
                        const u = userMap.get(String(doc.userId));
                        return {
                            rank: offset + idx + 1,
                            userId: String(doc.userId),
                            username: u?.username ?? "Unknown",
                            usernameCode: u?.usernameCode ?? null,
                            userRating: u?.rating ?? 0,
                            style: formatStyle(u?.style),
                            ...(u && { ...saveInfo(u._id), prdOnlineActive: isPrdOnlineActive(app, u) }),
                            ...formatPlay(doc),
                        };
                    }),
                },
            };
        },
    );
};

export default playRoutes;
