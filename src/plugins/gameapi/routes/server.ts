import { FastifyInstance, FastifyPluginAsync } from "fastify";
import type { UserDoc } from "../../../common/models/User";

function isParadigmOnlineActive(app: FastifyInstance, user: UserDoc): boolean {
    return (
        app.config.PARADIGM_ONLINE_ENABLED &&
        (app.config.PARADIGM_ONLINE_FORCE_ACTIVE ||
            (user.prdOnline && user.prdOnlineTime > Math.floor(Date.now() / 1000)))
    );
}

function getChartMaxRating(app: FastifyInstance, chartId: string): number {
    const [prefix, songName, difficulty] = chartId.split("/");
    const songData = app.gameDataService.getSongData(`${prefix}/${songName}`);
    if (!songData || !(difficulty in songData.charts)) {
        return -1;
    }

    const chartConst = songData.charts[difficulty as keyof typeof songData.charts];
    return Math.floor((chartConst + 1) * 1000 + 0.00002);
}

interface UploadResultRequest {
    chart_id: string;
    score: number;
    grade: number;
    combo: number;
    max_combo: number;
    decrypted_plus_count: number;
    decrypted_count: number;
    received_count: number;
    lost_count: number;
}

const serverRoutes: FastifyPluginAsync = async (app) => {
    app.get("/check", async (_request, reply) => {
        reply.code(204);
        return;
    });

    app.post(
        "/play/upload_result",
        {
            preHandler: app.authService.verifyAuthToken,
            config: { encrypted: true }
        },
        async (request) => {
            if (!request.user) {
                return { status: "failed", code: "USER_NOT_FOUND" };
            }

            const body = request.body as Partial<UploadResultRequest> | undefined;
            const numericFields: (keyof Omit<UploadResultRequest, "chart_id">)[] = [
                "score",
                "grade",
                "combo",
                "max_combo",
                "decrypted_plus_count",
                "decrypted_count",
                "received_count",
                "lost_count",
            ];
            if (
                !body ||
                typeof body.chart_id !== "string" ||
                numericFields.some(
                    (field) =>
                        typeof body[field] !== "number" ||
                        !Number.isFinite(body[field]),
                )
            ) {
                return { status: "error", msg: "Missing info" };
            }

            const {
                chart_id,
                score,
                grade,
                combo,
                max_combo,
                decrypted_plus_count,
                decrypted_count,
                received_count,
                lost_count,
            } = body as UploadResultRequest;

            const [prefix, songName] = chart_id.split("/");
            const songId = prefix && songName ? `${prefix}/${songName}` : "";
            const userSave = await app.userSaveService.getSave(request.user);
            const trackUnlockVal = songId ? Number(userSave.data.get(`/trackunlock/${songId}`) ?? 0) : 0;
            const isUnlocked = Number.isFinite(trackUnlockVal) && trackUnlockVal > 0;

            const previousBest = isUnlocked
                ? await app.playService.getChartBestPlay(request.user, chart_id)
                : null;

            const newResultEntry = await app.playService.submitPlay(
                request.user,
                chart_id,
                score,
                grade,
                combo,
                max_combo,
                decrypted_plus_count,
                decrypted_count,
                received_count,
                lost_count,
                isUnlocked,
            );

            const statsMap = await app.playService.getChartPlayStatsForCharts(request.user, [chart_id]);
            const stats = statsMap[chart_id] ?? { playTimes: 0, totalDecrypted: 0, totalReceived: 0, totalLost: 0 };

            if (!isUnlocked) {
                return {
                    status: "OK",
                    result_id: newResultEntry.id,
                    play_statistic: {
                        decrypted: stats.totalDecrypted,
                        received: stats.totalReceived,
                        lost: stats.totalLost,
                        play_times: stats.playTimes,
                    },
                    rating: request.user.rating,
                    single_rating: -1,
                    is_b15: false,
                    max_rating: -1,
                    is_best: false,
                    best_result: null,
                };
            }

            const is_best = !previousBest || score > previousBest.score;
            const paradigmOnlineActive = isParadigmOnlineActive(app, request.user);
            const chartMaxRating = paradigmOnlineActive ? getChartMaxRating(app, chart_id) : -1;
            const hasValidPoRating = paradigmOnlineActive && chartMaxRating >= 0;

            let is_b15 = false;
            if (hasValidPoRating && is_best) {
                const { season: seasonBestPlays } =
                    await app.playService.getBestPlaysBySeason(request.user);
                seasonBestPlays.sort((a, b) => b.rating - a.rating);
                is_b15 = seasonBestPlays
                    .slice(0, 15)
                    .some((play) => play.chartId === chart_id);
            }

            return {
                status: "OK",

                result_id: newResultEntry.id,
                play_statistic: {
                    decrypted: stats.totalDecrypted,
                    received: stats.totalReceived,
                    lost: stats.totalLost,
                    play_times: stats.playTimes
                },
                rating: request.user.rating,
                single_rating: hasValidPoRating ? newResultEntry.rating : -1,
                is_b15,
                max_rating: hasValidPoRating ? chartMaxRating : -1,

                is_best,
                best_result: previousBest ? {
                    create_time: Math.floor(previousBest.createdAt.getTime() / 1000),

                    chart_id,

                    score: previousBest.score,
                    grade: previousBest.grade,
                    rating: previousBest.rating,
                    combo: previousBest.combo,
                    max_combo: previousBest.maxCombo,

                    decrypted_plus_count: previousBest.stats.decrypted_plus,
                    decrypted_count: previousBest.stats.decrypted,
                    received_count: previousBest.stats.received,
                    lost_count: previousBest.stats.lost
                } : null,
            }
        }
    );

    app.get(
        "/maimaipass_event/status",
        {
            preHandler: app.authService.verifyAuthToken,
            config: { encrypted: true },
        },
        async (request) => {
            if (!request.user) {
                return { status: "failed", code: "USER_NOT_FOUND" };
            }

            return { status: 'OK', amount: 0, is_purchased: false };
        }
    );

    app.get(
        "/play/get_best",
        {
            preHandler: app.authService.verifyAuthToken,
            config: { encrypted: true },
        },
        async (request) => {
            if (!request.user) {
                return { status: "failed", code: "USER_NOT_FOUND" };
            }

            const bestPlays = await app.playService.getBestPlays(request.user);
            if (!bestPlays || bestPlays.length === 0) {
                return { status: "OK", data: [] };
            }

            const chartIds = bestPlays.map(p => p.chartId);
            const statsMap = await app.playService.getChartPlayStatsForCharts(request.user, chartIds);
            const paradigmOnlineActive = isParadigmOnlineActive(app, request.user);

            const data = bestPlays.map(play => {
                const stats = statsMap[play.chartId] ?? { playTimes: 0, totalDecrypted: 0, totalReceived: 0, totalLost: 0 };
                const maxRating = paradigmOnlineActive
                    ? getChartMaxRating(app, play.chartId)
                    : -1;

                return {
                    create_time: Math.floor(play.createdAt.getTime() / 1000),

                    chart_id: play.chartId,

                    score: play.score,
                    grade: play.grade,
                    rating: paradigmOnlineActive ? play.rating : -1,
                    max_rating: maxRating,

                    combo: play.combo,
                    max_combo: play.maxCombo,
                    decrypted_count: play.stats.decrypted,
                    decrypted_plus_count: play.stats.decrypted_plus,
                    received_count: play.stats.received,
                    lost_count: play.stats.lost,
                    
                    play_statistic: {
                        decrypted: stats.totalDecrypted,
                        received: stats.totalReceived,
                        lost: stats.totalLost,
                        play_times: stats.playTimes
                    },
                };
            });

            return { status: "OK", data };
        }
    );
};

export default serverRoutes;
