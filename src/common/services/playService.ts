import { FastifyInstance } from "fastify";
import { Types } from "mongoose";
import type { PlayResultDoc, PlayResultLean } from "../models/PlayResult";
import { UserDoc } from "../models/User";

export function buildPlayService(app: FastifyInstance) {
    const { User, PlayResult } = app.models;

    return {
        async getAllPlays(user: UserDoc): Promise<PlayResultLean[] | null> {
            return await PlayResult.find({ userId: user._id }).lean();
        },

        async getChartPlayById(
            user: UserDoc,
            playId: string,
        ): Promise<PlayResultLean | null> {
            return await PlayResult.findOne({ userId: user._id, _id: playId }).lean();
        },

        async getChartPlayByOnlyId(playId: string): Promise<PlayResultLean | null> {
            if (!Types.ObjectId.isValid(playId)) return null;
            return await PlayResult.findOne({ _id: playId }).lean();
        },

        async getChartPlays(
            user: UserDoc,
            chartId: string,
        ): Promise<PlayResultLean[] | null> {
            return await PlayResult.find({ userId: user._id, chartId }).lean();
        },

        async getChartPlayStatsForCharts(user: UserDoc, chartIds: string[]): Promise<Record<string, { playTimes: number; totalDecrypted: number; totalReceived: number; totalLost: number; maxRating: number }>> {
            if (chartIds.length === 0) return {};

            const stats = await PlayResult.aggregate([
                { $match: { userId: user._id, chartId: { $in: chartIds } } },
                {
                    $group: {
                        _id: "$chartId",
                        playTimes: { $sum: 1 },
                        totalDecrypted: { $sum: { $add: ["$stats.decrypted_plus", "$stats.decrypted"] } },
                        totalReceived: { $sum: "$stats.received" },
                        totalLost: { $sum: "$stats.lost" },
                        maxRating: { $max: "$rating" },
                    },
                },
            ]);

            const result: Record<string, { playTimes: number; totalDecrypted: number; totalReceived: number; totalLost: number; maxRating: number }> = {};
            for (const s of stats) {
                result[s._id] = {
                    playTimes: s.playTimes,
                    totalDecrypted: s.totalDecrypted,
                    totalReceived: s.totalReceived,
                    totalLost: s.totalLost,
                    maxRating: s.maxRating,
                };
            }
            return result;
        },

        async getBestPlays(user: UserDoc): Promise<PlayResultLean[] | null> {
            return await PlayResult.aggregate<PlayResultLean>([
                { $match: { userId: user._id, counted: { $ne: false } } },
                { $sort: { score: -1, createdAt: -1 } },
                {
                    $group: {
                        _id: "$chartId",
                        doc: { $first: "$$ROOT" },
                    },
                },
                { $replaceRoot: { newRoot: "$doc" } },
            ]);
        },

        async getBestPlaysBySeason(user: UserDoc, bestPlays?: PlayResultLean[] | null): Promise<{ season: PlayResultLean[], nonSeason: PlayResultLean[] }> {
            const plays = bestPlays !== undefined ? bestPlays : await this.getBestPlays(user);
            if (!plays) {
                return { season: [], nonSeason: [] };
            }

            const season: PlayResultLean[] = [];
            const nonSeason: PlayResultLean[] = [];

            for (const play of plays) {
                const slashIndex = play.chartId.indexOf("/");
                if (slashIndex === -1) {
                    nonSeason.push(play);
                    continue;
                }
                const [prefix, songName] = play.chartId.split("/");
                const songId = `${prefix}/${songName}`;
                const songData = app.gameDataService.getSongData(songId);

                if (songData) {
                    if ((songData.version.x == 4 && songData.version.y >= 8) || songData.version.x > 4) {
                        season.push(play);
                    } else {
                        nonSeason.push(play);
                    }
                }
            }

            return { season, nonSeason };
        },

        async getChartBestPlay(
            user: UserDoc,
            chartId: string,
        ): Promise<PlayResultLean | null> {
            return await PlayResult.findOne({ userId: user._id, chartId, counted: { $ne: false } }).sort(
                { score: -1 },
            ).lean();
        },

        async submitPlay(
            user: UserDoc,
            chartId: string,
            score: number,
            grade: number,
            combo: number,
            maxCombo: number,
            decrypted_plus: number,
            decrypted: number,
            received: number,
            lost: number,
            counted = true,
        ): Promise<PlayResultDoc> {
            let rating = 0;

            if (counted) {
                // s/songname/difficulty
                const [prefix, songName, difficulty] = chartId.split("/");
                const songId = `${prefix}/${songName}`;
                const songData = app.gameDataService.getSongData(songId);
                if (songData && difficulty in songData.charts) {
                    const constant =
                        songData.charts[difficulty as keyof typeof songData.charts];
                    rating = this.calculatePlayRating(score, constant);
                }
            }

            const result = await PlayResult.insertOne({
                userId: user._id,
                chartId,

                score,
                grade,
                combo,
                maxCombo,
                rating,
                counted,
                stats: {
                    decrypted_plus,
                    decrypted,
                    received,
                    lost,
                },
            });

            // After we submit a counted play, we update the player's rating
            if (counted) {
                await this.updatePlayerRating(user);
            }

            // Then we also add the play result to the user's rank play history
            await app.rankPlayService.addPlayResultToRankPlay(user, result);

            return result;
        },

        calculatePlayRating(score: number, chartConst: number): number {
            if (isNaN(chartConst) || chartConst == 0) return 0;

            const rewards = [
                [900000, 3],
                [930000, 1],
                [950000, 1],
                [970000, 1],
                [980000, 1],
                [990000, 1],
            ];

            let rating = 0;
            if (score >= 1009000) {
                rating =
                    chartConst * 10 +
                    7 +
                    Math.pow((score - 1009000) / 1000, 1.35) * 3;
            } else if (score >= 1000000) {
                rating = 10 * (chartConst + (2 * (score - 1000000)) / 30000);
            } else {
                for (const [scoreThreshold, reward] of rewards) {
                    if (score >= scoreThreshold) {
                        rating += reward;
                    }
                }
                rating +=
                    10 * (chartConst * Math.pow(score / 1000000, 1.5) - 0.9);
            }
            rating = Math.floor(Math.max(rating, 0) * 100 + 0.00002);

            return rating;
        },

        async updatePlayerRating(user: UserDoc, existingBestPlays?: PlayResultLean[] | null): Promise<PlayResultLean[]> {
            const allBestPlays = existingBestPlays !== undefined ? existingBestPlays : await this.getBestPlays(user);
            if (!allBestPlays) {
                return [];
            }

            const { season: latestSeasonPlays, nonSeason: otherPlays } = await this.getBestPlaysBySeason(user, allBestPlays);
            latestSeasonPlays.sort((a, b) => b.rating - a.rating);
            otherPlays.sort((a, b) => b.rating - a.rating);

            const topLatestSeasonPlays = latestSeasonPlays.slice(0, 15);
            const topOtherPlays = otherPlays.slice(0, 35);

            const selectedPlays = [...topLatestSeasonPlays, ...topOtherPlays];

            let totalRating = 0;
            for (const play of selectedPlays) {
                totalRating += play.rating;
            }
            const finalRating = Math.floor((totalRating / 50) * 100);

            const result = await User.findByIdAndUpdate(
                user._id,
                { rating: finalRating },
                { new: true },
            );
            if (result) {
                user.rating = result.rating;
            }

            return allBestPlays;
        },
        
        async recalculateAllRatings() {
            console.log("Starting rating recalculation");
            
            const playsCursor = PlayResult.find({ counted: { $ne: false } }).cursor();
            for await (const play of playsCursor) {
                const [prefix, songName, difficulty] = play.chartId.split("/");
                const songId = `${prefix}/${songName}`;
                const songData = app.gameDataService.getSongData(songId);
                
                if (songData && difficulty in songData.charts) {
                    const constant = songData.charts[difficulty as keyof typeof songData.charts];
                    const newRating = this.calculatePlayRating(play.score, constant);
                    
                    if (play.rating !== newRating) {
                        await PlayResult.updateOne({ _id: play._id }, { $set: { rating: newRating } });
                    }
                }
            }

            const usersCursor = User.find().cursor();
            for await (const user of usersCursor) {
                await this.updatePlayerRating(user);
            }
            console.log("Rating recalculation complete");
        },
    };
}
