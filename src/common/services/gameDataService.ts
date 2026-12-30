import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { readFileSync, createReadStream, existsSync, statSync } from "fs";
import path from "path";

interface PurchaseItem {
    cost: number;
    moneyType: "ac" | "dp" | "navi";
    productType: "main" | "side" | "single" | "skin";
    discount: {
        afterDiscount: number;
        beforeDiscount: number;
        discountTime: number;
        enable: boolean;
    };
    limitedTime: number;
    startTime: number;
}

interface PrdOnlinePurchase {
    price: number;
    days: number;
    rewardPoint: number;
    gear: number;
}

interface GearData {
    gear: number;
    cost: number;
    dp: number;
}

interface SongData {
    songId: string;
    title: string;
    bpm: string;
    composer: string;
    illustrator: string;
    version: {
        x: number;
        y: number;
        z: number;
    };
    genre: string;
    charts: {
        detected: number;
        invaded: number;
        massive: number;
        reboot: number;
    };
    charters?: Record<string, string>;
}

interface RankReward {
    id: string;
    // The server actually send conditions like this
    // ["1", "star_value"]
    // Since only "1" is used, we only store the star value
    star: number;
    reward: {
        // Internally, "dp" corresponds to "0", "title" to "1" and "background" to "2"
        type: "dp" | "title" | "background";
        value: string | number;
    };
}

interface RankData {
    id: string;
    level: number;
    type: number;
    borders: [number, number];
    starBorders: [number, number];
    untilTime: number;
    cost: number;
    playCostType: "dp";
    charts: string[];
    rewards: RankReward[];
    gauge: {
        type: number;
        values: {
            decrypted: number;
            received: number;
            lost: number;
        };
    };
    unlockTag: Record<string, string[]>;
}

interface BattleData {
    enabled: boolean;
    announcement: string;
    endTime: number;

    seasonId: string;
    seasonStartTime: number;
    seasonEndTime: number;
    timeSlots: {
        start: string;
        end: string;
    }[];
}

interface AnnouncementData {
    id: string;
    level: number;
    title: string;
    content: string;
    sendTime: number;
    updateTime: number;
    link: { addr: string; text: string }[];
}

interface SongMetaData  {

}

interface TranslationData {
    "jp": Record<string, string>;
}

export interface SearchMetaSongEntry {
    songname?: string[];
    artist?: string[];
    album?: string[];
    genre?: string[];
}

export interface SearchMetaData {
    album: Record<string, string[]>;
    song: Record<string, SearchMetaSongEntry>;
}

export interface RogueSkinConfig {
    character_id: string;
    skin_id: string;
    san_max_delta: number;
}

export interface RogueCardEffectConfig {
    effect_id: string;
    params: Record<string, unknown>;
    trigger: string;
    activation_scope: string;
    effect_category: string;
}

export interface RogueCardConfig {
    card_id: string;
    rarity: "common" | "uncommon" | "rare" | "bad";
    base_score: number;
    score_multiplier: number;
    tags: string[];
    settlement_priority: number;
    default_destination: "discard" | "exhaust" | "draw";
    effects: RogueCardEffectConfig[];
    icon_ids?: string[];
    held_icon_ids?: string[];
    enabled: boolean;
}

export interface RogueNodeBuffConfig {
    buff_id: string;
    icon_ids: string[];
    effect_id: string;
    params: number[];
    score_multiplier_delta: number;
    enabled: boolean;
}

export interface RogueConfigData {
    ruleset_id: string;
    mode_status: string;
    enabled_modes: string[];
    difficulties: number[];
    san_unit: number;
    base_max_san: number;
    characters: string[];
    skins: RogueSkinConfig[];
    hand_refill_target: number;
    cards: RogueCardConfig[];
    node_buffs: RogueNodeBuffConfig[];
    icon_types: Record<string, boolean>;
    implemented_actions: string[];
}

export interface RogueShopCatalogItem {
    product_id: string;
    expires_at: number | null;
    type: string;
    item_id: string;
    amount: number;
    point_cost: number;
    max_count: number;
    enabled: boolean;
}

export interface RogueData {
    config: RogueConfigData;
    skin_initial_cards: Record<string, string>;
    shop: {
        catalog_version: string;
        items: RogueShopCatalogItem[];
    };
}

interface TitleTextEntry {
    text?: { en?: string; zh?: string; tc?: string; jp?: string };
    way?: { en?: string; zh?: string; tc?: string; jp?: string };
}

export interface GameData {
    titles: string[];
    titleTexts: Record<string, TitleTextEntry>;
    storyLevels: Record<string, number[]>;
    backgrounds: string[];
    purchases: Record<string, PurchaseItem>;
    gears: GearData[];
    songs: SongData[];
    ranks: RankData[];
    battleData: BattleData;
    announcements: AnnouncementData[];
    songMeta: SongMetaData;
    translation: TranslationData;
    searchMeta: SearchMetaData;
    rogueData: RogueData;
    prdOnlinePurchases: PrdOnlinePurchase[];
    catalog: {
        metadata: {
            version: string;
        };
        ios: {
            data: any;
            checksum: any;
        };
        android: {
            data: any;
            checksum: any;
        };
    }
}

export function buildGameDataService(app: FastifyInstance) {
    const titlesPath = path.join(__dirname, "../../../data/titles.json");
    const titleTextsPath = path.join(__dirname, "../../../data/title_texts.json");
    const storyLevelsPath = path.join(__dirname, "../../../data/story_levels.json");
    const backgroundsPath = path.join(__dirname, "../../../data/backgrounds.json");
    const purchasesPath = path.join(__dirname, "../../../data/purchases.json");
    const gearsPath = path.join(__dirname, "../../../data/gears.json");
    const songsPath = path.join(__dirname, "../../../data/songs.json");
    const ranksPath = path.join(__dirname, "../../../data/ranks.json");
    const battlePath = path.join(__dirname, "../../../data/battle.json");
    const announcementsPath = path.join(__dirname, "../../../data/announcements.json");
    const songMetaPath = path.join(__dirname, "../../../data/songmeta.json");
    const translationPath = path.join(__dirname, "../../../data/translation.json");
    const searchMetaPath = path.join(__dirname, "../../../data/search_meta.json");
    const rogueDataPath = path.join(__dirname, "../../../data/rogue.json");
    const prdOnlinePurchasesPath = path.join(__dirname, "../../../data/prdonline_purchases.json");

    const iosCatalogPath = path.join(__dirname, "../../../data/catalog/ios/catalog.json");
    const iosCatalogChecksumPath = path.join(__dirname, "../../../data/catalog/ios/catalog_checksum.json");
    const androidCatalogPath = path.join(__dirname, "../../../data/catalog/android/catalog.json");
    const androidCatalogChecksumPath = path.join(__dirname, "../../../data/catalog/android/catalog_checksum.json");

    let gameData: GameData = {
        titles: JSON.parse(readFileSync(titlesPath, "utf8")),
        titleTexts: existsSync(titleTextsPath)
            ? JSON.parse(readFileSync(titleTextsPath, "utf8"))
            : {},
        storyLevels: JSON.parse(readFileSync(storyLevelsPath, "utf8")),
        backgrounds: JSON.parse(readFileSync(backgroundsPath, "utf8")),
        purchases: JSON.parse(readFileSync(purchasesPath, "utf8")),
        gears: JSON.parse(readFileSync(gearsPath, "utf8")),
        songs: JSON.parse(readFileSync(songsPath, "utf8")),
        ranks: JSON.parse(readFileSync(ranksPath, "utf8")),
        battleData: JSON.parse(readFileSync(battlePath, "utf8")),
        announcements: JSON.parse(readFileSync(announcementsPath, "utf8")),
        songMeta: existsSync(songMetaPath)
            ? JSON.parse(readFileSync(songMetaPath, "utf8"))
            : {},
        translation: existsSync(translationPath)
            ? JSON.parse(readFileSync(translationPath, "utf8"))
            : {},
        searchMeta: existsSync(searchMetaPath)
            ? JSON.parse(readFileSync(searchMetaPath, "utf8"))
            : { album: {}, song: {} },
        rogueData: JSON.parse(readFileSync(rogueDataPath, "utf8")),
        prdOnlinePurchases: JSON.parse(readFileSync(prdOnlinePurchasesPath, "utf8")),
        catalog: {
            metadata: JSON.parse(readFileSync(path.join(__dirname, "../../../data/catalog/metadata.json"), "utf8")),
            ios: {
                data: readFileSync(iosCatalogPath, "utf8"),
                checksum: readFileSync(iosCatalogChecksumPath, "utf8")
            },
            android: {
                data: readFileSync(androidCatalogPath, "utf8"),
                checksum: readFileSync(androidCatalogChecksumPath, "utf8")
            }
        }
    };

     return {
        getPurchases(): Record<string, PurchaseItem> {
            return gameData.purchases;
        },

        getPurchaseById(id: string): PurchaseItem | undefined {
            return gameData.purchases[id];
        },

        getPrdOnlinePurchases(): PrdOnlinePurchase[] {
            return gameData.prdOnlinePurchases;
        },

        getGearData(gearId: number): GearData | undefined {
            return gameData.gears.find((gear) => gear.gear == gearId);
        },

        getSongs(): SongData[] {
            return gameData.songs;
        },

        getSongData(songId: string): SongData | undefined {
            return gameData.songs.find((song) => song.songId == songId);
        },

        getRanks(): RankData[] {
            return gameData.ranks;
        },

        getRankData(id: string): RankData | undefined {
            return gameData.ranks.find((rank) => rank.id == id);
        },

        getBattleData(): BattleData {
            return gameData.battleData;
        },

        getAnnouncements(): AnnouncementData[] {
            return gameData.announcements;
        },

        getTranslations(): TranslationData {
            return gameData.translation;
        },

        getTitleText(id?: string | null, lang: "en" | "zh" | "tc" | "jp" = "en"): string | null {
            if (!id) return null;
            const entry = gameData.titleTexts[id];
            return entry?.text?.[lang] || entry?.text?.en || null;
        },

        /**
         * The "Lv." on the profile card. The game has no stored level: it adds up, for every story chapter in the
         * save, how many exploration tiers (StoryMeta rewardLevels.cumsumExplore) the chapter's points have reached.
         */
        getPlayerLevel(saveData?: Map<string, unknown> | Record<string, unknown> | null): number {
            const entries = saveData instanceof Map ? saveData.entries() : Object.entries(saveData ?? {});
            let level = 0;
            for (const [key, points] of entries) {
                if (!key.startsWith("/storyexp/")) continue;
                const tiers = gameData.storyLevels[key.slice("/storyexp/".length)] ?? [];
                level += tiers.filter((tier) => tier <= Number(points)).length;
            }
            return level;
        },

        getSongMeta(): SongMetaData {
            return gameData.songMeta;
        },

        getSearchMeta(): SearchMetaData {
            return gameData.searchMeta;
        },

        getRogueData(): RogueData {
            return gameData.rogueData;
        },

        getCatalogMetadata(): { version: string } {
            return gameData.catalog.metadata;
        },

        getCatalog(platform: "ios" | "android"): { data: any; checksum: any } {
            return gameData.catalog[platform];
        },

        assetExists(platform: "ios" | "android", assetPath: string): boolean {
            const basePath = path.join(__dirname, `../../../assets/${platform}/`);
            const fullPath = path.join(basePath, assetPath);
            if (!fullPath.startsWith(basePath)) {
                return false;
            }

            return existsSync(fullPath);
        },

        createAssetBinaryStreaming(request: FastifyRequest, reply: FastifyReply, platform: "ios" | "android", assetPath: string) {
            const basePath = path.join(__dirname, `../../../assets/${platform}/`);
            const fullPath = path.join(basePath, assetPath);

            if (!fullPath.startsWith(basePath)) {
                throw new Error("Invalid asset path");
            }

            const stat = statSync(fullPath);
            const size = stat.size;
            reply.header("Accept-Ranges", "bytes");

            if (request.headers["range"]) {
                reply.status(206);
                const range = request.headers["range"] as string;
                const parts = range.replace(/bytes=/, "").split("-");
                const start = parseInt(parts[0], 10);
                const end = parts[1] ? parseInt(parts[1], 10) : size - 1;
                const chunkSize = (end - start) + 1;

                if (isNaN(start) || isNaN(end) || start < 0 || end >= size || start > end) {
                    reply.status(416);
                    reply.header("Content-Range", `bytes */${size}`);
                    throw new Error("Invalid range");
                }

                reply.header("Content-Range", `bytes ${start}-${end}/${size}`);
                reply.header("Content-Length", chunkSize.toString());
                return createReadStream(fullPath, { start, end });
            }

            reply.header("Content-Length", size.toString());
            return createReadStream(fullPath);
        },

        difficultyStringToNumber(difficulty: string): number {
            switch (difficulty.toLowerCase()) {
                case "detected":
                    return 0;
                case "invaded":
                    return 1;
                case "massive":
                    return 2;
                case "reboot":
                    return 3;
                default:
                    throw new Error(`Unknown difficulty: ${difficulty}`);
            }
        }
    };
}
