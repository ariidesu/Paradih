import { FastifyInstance } from "fastify";
import { Types } from "mongoose";
import type { UserDoc } from "../models/User";
import type { RogueRunDoc } from "../models/RogueRun";
import type {
    RogueCardConfig,
    RogueCardEffectConfig,
    RogueConfigData,
    RogueNodeBuffConfig,
} from "./gameDataService";

export class RogueApiError extends Error {
    constructor(
        public readonly httpStatus: number,
        public readonly code: string,
        public readonly issues?: string[],
    ) {
        super(code);
    }
}

export type RogueZone = "draw" | "hand" | "in_play" | "discard" | "exhaust";

export interface RogueDeckCard {
    card_instance_id: string;
    card_id: string;
    zone: RogueZone;
    position?: number;
    use_count?: number;
    preserved_base_score?: number;
    preserved_score_multiplier?: number;
}

export interface RoguePartyMember {
    character_id: string;
    skin_id: string;
    initial_card_id: string;
}

export interface RogueNodeMapEntry {
    node_index: number;
    node_type: "normal" | "hard" | "boss";
    has_buff: boolean;
    node_buffs: string[];
    icon_ids: string[];
}

export interface RogueGameNode {
    node_id: string;
    node_index: number;
    node_type: "normal" | "hard" | "boss";
    story_id: string;
    chart_id: string;
    chart_base_score: number;
    min_play_count: number;
    node_buffs: string[];
    icon_ids: string[];
}

export interface RogueNodeProgress {
    node_id: string;
    phase: "preparing" | "playing" | "reward" | "closed";
    outcome: string | null;
}

export interface RoguePlayedCardSnapshot {
    card_instance_id: string;
    card_id: string;
    tags: string[];
    rarity: string;
    play_order: number;
    hand_position: number;
    settlement_priority: number;
    settlement_order: number;
}

export interface RogueEffectiveCardBuff {
    source_card_instance_id: string;
    card_id: string;
    effect_index: number;
    effect_id: string;
    params: Record<string, unknown>;
    trigger: string;
    activation_scope: string;
    effect_category: string;
}

export interface RogueTimingWindowDeltas {
    decrypted_plus_delta_ms: number;
    decrypted_delta_ms: number;
    received_delta_ms: number;
}

export interface RogueCardScoreContribution {
    card_instance_id: string;
    base_score: string;
    multiplier_delta: string;
    suppression: string | null;
}

export interface RogueScoreContext {
    chart_base_score: number;
    card_base_score: string;
    additional_score: string;
    card_multiplier: string;
    card_contributions: RogueCardScoreContribution[];
    combined_multiplier: string | null;
    known_subtotal: string | null;
}

export interface RogueScoreBreakdown extends RogueScoreContext {
    multipliers: { source: string; value: string }[];
    formula_value: string;
    floored_score: string;
    minimum_applied: boolean;
    node_score: number;
}

export interface RogueSettlementCardOp {
    operation?: string;
    source_card_instance_id?: string;
    source_effect_id?: string;
    target_card_instance_ids?: string[];
    card_id?: string;
    from_zone?: string;
    to_zone?: string;
    count?: number;
    mode?: string;
}

export interface RogueSanChange {
    operation?: string;
    source_card_instance_id?: string;
    source_effect_id?: string;
    before?: number;
    after?: number;
    delta?: number;
}

export interface RoguePendingCondition {
    card_instance_id: string;
    effect_id: string;
    condition: string;
}

export interface RogueCardSettlement {
    timing_window_deltas: RogueTimingWindowDeltas;
    node_id: string;
    settled_at: number;
    hand_before_cards: {
        card_instance_id: string;
        card_id: string;
        zone: string;
        position?: number;
    }[];
    played_cards: RoguePlayedCardSnapshot[];
    settlement_card_instance_ids: string[];
    suppression_results: RogueSettlementCardOp[];
    icon_ids: string[];
    node_buffs: string[];
    card_buffs: RogueEffectiveCardBuff[];
    score_context: RogueScoreContext;
    card_changes: RogueSettlementCardOp[];
    san_before: number;
    san_after: number;
    san_changes: RogueSanChange[];
    pending_conditions: RoguePendingCondition[];
}

export interface RoguePlayStartSnapshot {
    timing_window_deltas: RogueTimingWindowDeltas;
    icon_ids: string[];
    node_id: string;
    san: number;
    max_san: number;
    card_buffs: RogueEffectiveCardBuff[];
    hand: {
        card_instance_id: string;
        card_id: string;
        zone: string;
        position?: number;
    }[];
    played_cards: RoguePlayedCardSnapshot[];
    protection_effects: RogueEffectiveCardBuff[];
    protection_trigger_limit: number | null;
    global_buffs: unknown[];
    node_buffs: string[];
    judgment_damage: {
        decrypted_plus_count: number;
        decrypted_count: number;
        received_count: number;
        lost_count: number;
    };
}

export interface RogueAttempt {
    attempt_id: string;
    node_id: string;
    attempt_no: number;
    status: "started" | "accepted" | "superseded";
    previous_attempt_id: string | null;
    start_san: number;
    start_max_san: number;
    started_at: number;
}

export interface RoguePerformance {
    score: number;
    grade: number;
    combo: number;
    max_combo: number;
    decrypted_plus_count: number;
    decrypted_count: number;
    received_count: number;
    lost_count: number;
}

export interface RogueNodeResult {
    node_id: string;
    accepted_attempt_id: string;
    node_score: number;
    total_score_after: number;
    score_breakdown: RogueScoreBreakdown | null;
    san_before_cards: number;
    san_after_cards: number;
    san_after_play: number;
    server_post_play_san_delta: number;
    san_after_settlement: number;
    settled_at: number;
    performance: RoguePerformance;
    protection_usage: unknown[];
    conditions: { fc: boolean; ad: boolean };
    card_changes: RogueSettlementCardOp[];
    san_changes: RogueSanChange[];
}

export interface RogueReward {
    node_id: string;
    offer_id: string;
    stage: "choice_pending" | "card_pending" | "resolved";
    choice: "card" | "rest" | null;
    rest_san_amount: number;
    candidate_card_ids?: string[];
    selected_card_id: string | null;
    granted_instance_id: string | null;
    san_before_choice: number;
    san_after_choice: number | null;
    resolved_at: number | null;
}

export interface RogueNodeView {
    node: RogueGameNode;
    node_progress: RogueNodeProgress;
    card_settlement: RogueCardSettlement | null;
    play_start_snapshot: RoguePlayStartSnapshot | null;
    current_attempt: RogueAttempt | null;
    node_result: RogueNodeResult | null;
    reward: RogueReward | null;
    // Internal metadata omitted from serialized responses
    _pendingFinishEffects?: {
        card_instance_id: string;
        card_id: string;
        effect: RogueCardEffectConfig;
    }[];
    _cardBaseScoreNum?: number;
    _cardMultiplierNum?: number;
}

export interface RogueRunResult {
    play_id: string;
    outcome: "cleared" | "failed" | "abandoned";
    end_reason: string;
    final_score: number;
    remaining_san: number;
    completed_node_count: number;
    points_awarded: number;
    ended_at: number;
}

const DEFAULT_STARTER_SKINS: { character_id: string; skin_id: string }[] = [
    { character_id: "para", skin_id: "para/default" },
    { character_id: "alkaid", skin_id: "alkaid/default" },
    { character_id: "log", skin_id: "log/default" },
];

const BASE_STARTER_DECK: { card_id: string; count: number }[] = [
    { card_id: "card_time_01", count: 2 },
    { card_id: "card_time_02", count: 2 },
    { card_id: "card_space_01", count: 2 },
    { card_id: "card_space_02", count: 2 },
    { card_id: "card_fc_san_change_01", count: 1 },
    { card_id: "card_ad_san_change_01", count: 1 },
    { card_id: "card_san_judgement_01", count: 1 },
    { card_id: "card_san_judgement_03", count: 1 },
];

const DEFAULT_REST_SAN_AMOUNT = 250000;
const BASE_JUDGMENT_DAMAGE = {
    decrypted_plus_count: 0,
    decrypted_count: 0,
    received_count: 10000,
    lost_count: 50000,
};

const STORY_FIXED_NODES: Record<
    number,
    { songId: string; constants: { detected: number; invaded: number; massive: number }; unlockMask: number }
> = {
    3: { songId: "s/reincarnate", constants: { detected: 5.0, invaded: 11.5, massive: 15.7 }, unlockMask: 1031 },
    6: { songId: "s/akhirah", constants: { detected: 6.0, invaded: 13.0, massive: 16.3 }, unlockMask: 1031 },
    9: { songId: "s/microcosmicevolution", constants: { detected: 8.0, invaded: 14.0, massive: 16.8 }, unlockMask: 1031 },
};

const STORY_FIXED_SONG_IDS = new Set(Object.values(STORY_FIXED_NODES).map((n) => n.songId));

function getStoryNormalConstantRange(difficulty: number, nodeIndex: number): [number, number] {
    if (difficulty === 0) {
        if (nodeIndex <= 2) return [1.0, 4.5];
        if (nodeIndex <= 5) return [3.5, 5.5];
        return [4.0, 7.0];
    }
    if (difficulty === 1) {
        if (nodeIndex <= 2) return [8.0, 10.5];
        if (nodeIndex <= 5) return [9.5, 12.0];
        return [11.5, 14.0];
    }
    if (nodeIndex <= 2) return [13.0, 14.5];
    if (nodeIndex <= 5) return [14.5, 16.0];
    return [15.0, 16.5];
}

function newHexId(): string {
    return new Types.ObjectId().toHexString();
}

function nowSec(): number {
    return Math.floor(Date.now() / 1000);
}

function roundDecimal(value: number, precision = 6): number {
    const factor = Math.pow(10, precision);
    const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
    return Object.is(rounded, -0) ? 0 : rounded;
}

function fmtDecimal(value: number, minDecimals = 0): string {
    const clean = roundDecimal(value, 6);
    if (minDecimals > 0) {
        const str = clean.toString();
        const dot = str.indexOf(".");
        if (dot === -1) return `${str}.${"0".repeat(minDecimals)}`;
        const decimals = str.length - dot - 1;
        if (decimals < minDecimals) return `${str}${"0".repeat(minDecimals - decimals)}`;
        return str;
    }
    return clean.toString();
}

function shuffleInPlace<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function randInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function sampleWithoutReplacement<T>(arr: T[], count: number): T[] {
    const copy = [...arr];
    shuffleInPlace(copy);
    return copy.slice(0, Math.max(0, Math.min(count, copy.length)));
}

function sanitizeNodeView(nv: RogueNodeView): Omit<RogueNodeView, "_pendingFinishEffects" | "_cardBaseScoreNum" | "_cardMultiplierNum"> {
    return {
        node: nv.node,
        node_progress: nv.node_progress,
        card_settlement: nv.card_settlement ?? null,
        play_start_snapshot: nv.play_start_snapshot ?? null,
        current_attempt: nv.current_attempt ?? null,
        node_result: nv.node_result ?? null,
        reward: nv.reward ?? null,
    };
}

function formatDeckCard(c: RogueDeckCard, includePosition: boolean) {
    const base: { card_instance_id: string; card_id: string; zone: RogueZone; position?: number } = {
        card_instance_id: c.card_instance_id,
        card_id: c.card_id,
        zone: c.zone,
    };
    if (includePosition && typeof c.position === "number") {
        base.position = c.position;
    }
    return base;
}

function computeDeckCounts(deck: RogueDeckCard[]) {
    const counts = { draw: 0, hand: 0, in_play: 0, discard: 0, exhaust: 0 };
    for (const c of deck) {
        if (c.zone in counts) {
            counts[c.zone]++;
        }
    }
    return counts;
}

function getOrderedHand(deck: RogueDeckCard[]) {
    return deck
        .filter((c) => c.zone === "hand")
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((c) => formatDeckCard(c, true));
}

function computeAvailableActions(run: RogueRunDoc): string[] {
    if (run.runStatus !== "active") {
        return [];
    }
    const active = run.activeNode as RogueNodeView | null;
    if (!active) {
        return ["enter_node", "abandon_play"];
    }
    switch (active.node_progress.phase) {
        case "preparing":
            return ["settle_cards", "abandon_play"];
        case "playing":
            return ["retry_node", "finish_node", "abandon_play"];
        case "reward":
            if (active.reward?.stage === "card_pending") {
                return ["pick_reward_card", "abandon_play"];
            }
            return ["choose_reward", "abandon_play"];
        default:
            return ["enter_node", "abandon_play"];
    }
}

export function buildRunView(run: RogueRunDoc) {
    const deck = (run.deck || []) as RogueDeckCard[];
    const active = run.activeNode as RogueNodeView | null;
    return {
        play_id: run.id,
        mode: run.mode,
        difficulty: run.difficulty,
        party: run.party as RoguePartyMember[],
        run_status: run.runStatus,
        san: run.san,
        max_san: run.maxSan,
        total_score: run.totalScore,
        current_node_index: run.currentNodeIndex,
        current_node_id: run.currentNodeId ?? null,
        last_closed_node_id: run.lastClosedNodeId ?? null,
        hand: getOrderedHand(deck),
        deck_counts: computeDeckCounts(deck),
        node: active ? active.node : null,
        available_actions: computeAvailableActions(run),
        node_map: (run.nodeMap || []) as RogueNodeMapEntry[],
        outcome: run.outcome ?? null,
        completed_node_count: run.completedNodeCount,
        global_buffs: run.globalBuffs || [],
        final_result: run.finalResult ?? null,
        last_node_result: run.lastNodeResult ?? null,
        node_progress: active ? active.node_progress : null,
        card_settlement: active ? active.card_settlement ?? null : null,
        play_start_snapshot: active ? active.play_start_snapshot ?? null : null,
        current_attempt: active ? active.current_attempt ?? null : null,
        node_result: active ? active.node_result ?? null : null,
        reward: active ? active.reward ?? null : null,
    };
}

export function buildRogueService(app: FastifyInstance) {
    const { User, RogueRun, RogueShopExchange } = app.models;

    function getConfigData(): RogueConfigData {
        return app.gameDataService.getRogueData().config;
    }

    function getRulesetId(): string {
        return getConfigData().ruleset_id;
    }

    function getCardMap(): Map<string, RogueCardConfig> {
        const map = new Map<string, RogueCardConfig>();
        for (const c of getConfigData().cards) {
            map.set(c.card_id, c);
        }
        return map;
    }

    function getNodeBuffMap(): Map<string, RogueNodeBuffConfig> {
        const map = new Map<string, RogueNodeBuffConfig>();
        for (const b of getConfigData().node_buffs) {
            map.set(b.buff_id, b);
        }
        return map;
    }

    function resolveCardIconIds(card: RogueCardConfig): string[] {
        const config = getConfigData();
        const result: string[] = [];
        if (card.icon_ids && card.icon_ids.length > 0) {
            for (const id of card.icon_ids) {
                if (!result.includes(id)) result.push(id);
            }
            return result;
        }
        if (card.card_id === "card_normal_log") {
            if ("icon_card_normal_log_gameplay" in config.icon_types) {
                result.push("icon_card_normal_log_gameplay");
            }
            return result;
        }
        if (card.card_id === "card_golden_log") {
            if ("icon_card_golden_log_gameplay" in config.icon_types) {
                result.push("icon_card_golden_log_gameplay");
            }
            return result;
        }
        const candidate = `icon_${card.card_id}`;
        if (candidate in config.icon_types) {
            result.push(candidate);
        }
        return result;
    }

    function ensureUserRogue(user: UserDoc) {
        if (!user.rogue) {
            user.rogue = {
                currentPlayId: null,
                endlessUnlocked: false,
                pointBalance: 0,
                storyBestScore: 0,
                endlessBestScore: 0,
                shopExchanges: new Map<string, number>(),
            };
        }
        return user.rogue;
    }

    async function getSelectableSkins(user: UserDoc) {
        const rogueData = app.gameDataService.getRogueData();
        const config = rogueData.config;
        const userSave = await app.userSaveService.getSave(user);

        const unlockedSkinIds = new Set<string>();
        for (const def of DEFAULT_STARTER_SKINS) {
            unlockedSkinIds.add(def.skin_id);
        }
        if (userSave?.data) {
            for (const [key, val] of userSave.data.entries()) {
                if (key.startsWith("/skinunlock/") && Number(val) > 0) {
                    unlockedSkinIds.add(key.slice("/skinunlock/".length));
                }
            }
        }

        const selectable_skin: Record<string, string[]> = {};
        const party_options: RoguePartyMember[] = [];

        for (const skin of config.skins) {
            if (!unlockedSkinIds.has(skin.skin_id)) continue;
            if (!selectable_skin[skin.character_id]) {
                selectable_skin[skin.character_id] = [];
            }
            selectable_skin[skin.character_id].push(skin.skin_id);
            party_options.push({
                character_id: skin.character_id,
                skin_id: skin.skin_id,
                initial_card_id: rogueData.skin_initial_cards[skin.skin_id] ?? `card_${skin.character_id}_original`,
            });
        }

        return { selectable_skin, party_options };
    }

    function generateStoryNodeMap(): RogueNodeMapEntry[] {
        const enabledBuffs = getConfigData().node_buffs.filter((b) => b.enabled);
        const nodeMap: RogueNodeMapEntry[] = [];
        for (let i = 1; i <= 9; i++) {
            const nodeType: "normal" | "hard" | "boss" =
                i === 9 ? "boss" : i === 3 || i === 6 ? "hard" : "normal";
            const hasBuff = nodeType === "hard" || nodeType === "boss";
            let buffIds: string[] = [];
            let iconIds: string[] = [];
            if (hasBuff && enabledBuffs.length > 0) {
                const picked = pickRandom(enabledBuffs);
                buffIds = [picked.buff_id];
                iconIds = [...picked.icon_ids];
            }
            nodeMap.push({
                node_index: i,
                node_type: nodeType,
                has_buff: hasBuff,
                node_buffs: buffIds,
                icon_ids: iconIds,
            });
        }
        return nodeMap;
    }

    async function pickChartForNode(
        user: UserDoc,
        mode: string,
        difficulty: number,
        nodeIndex: number,
        nodeType: "normal" | "hard" | "boss",
        usedChartIds: string[],
    ): Promise<{ chart_id: string; chart_base_score: number }> {
        const diffKey: "detected" | "invaded" | "massive" =
            difficulty === 0 ? "detected" : difficulty === 1 ? "invaded" : "massive";

        // Story mode hard/boss nodes (3, 6, 9) are fixed to the 3 Rogue prize songs
        if (mode === "story" && nodeIndex in STORY_FIXED_NODES) {
            const fixed = STORY_FIXED_NODES[nodeIndex];
            const songData = app.gameDataService.getSongData(fixed.songId);
            const songConst = songData?.charts[diffKey];
            const constant =
                typeof songConst === "number" && songConst > 0 ? songConst : fixed.constants[diffKey];
            const baseScore = Math.max(1000, Math.round(constant * 1000) + randInt(-100, 100));
            return { chart_id: `${fixed.songId}/${diffKey}`, chart_base_score: baseScore };
        }

        const usedSet = new Set(usedChartIds);
        const userSave = await app.userSaveService.getSave(user);
        const unlockedSongIds = new Set<string>();
        if (userSave?.data) {
            for (const [key, val] of userSave.data.entries()) {
                if (key.startsWith("/trackunlock/") && Number(val) > 0) {
                    unlockedSongIds.add(key.slice("/trackunlock/".length));
                }
            }
        }

        const diffKeys: ("detected" | "invaded" | "massive")[] = ["detected", "invaded", "massive"];
        const [minConst, maxConst] = getStoryNormalConstantRange(difficulty, nodeIndex);

        const allNormalCharts: { chart_id: string; songId: string; diff: string; constant: number }[] = [];
        for (const song of app.gameDataService.getSongs()) {
            if (STORY_FIXED_SONG_IDS.has(song.songId)) continue;
            for (const dk of diffKeys) {
                const constant = song.charts[dk];
                if (typeof constant !== "number" || constant <= 0) continue;
                allNormalCharts.push({ chart_id: `${song.songId}/${dk}`, songId: song.songId, diff: dk, constant });
            }
        }

        const inBand = allNormalCharts.filter(
            (c) => !usedSet.has(c.chart_id) && c.constant >= minConst && c.constant <= maxConst,
        );
        const inBandUnlocked = inBand.filter((c) => unlockedSongIds.has(c.songId));

        let pool = inBandUnlocked.length >= 3 ? inBandUnlocked : inBand;
        if (pool.length === 0) {
            const sameDiff = allNormalCharts.filter((c) => c.diff === diffKey && !usedSet.has(c.chart_id));
            pool = sameDiff.length > 0 ? sameDiff : allNormalCharts.filter((c) => c.diff === diffKey);
        }

        if (pool.length === 0) {
            return { chart_id: `s/awakeninruins/${diffKey}`, chart_base_score: 4000 };
        }

        const chosen = pickRandom(pool);
        const baseScore = Math.max(1000, Math.round(chosen.constant * 1000) + randInt(-100, 100));
        return { chart_id: chosen.chart_id, chart_base_score: baseScore };
    }

    async function grantStoryNodeSongPrize(user: UserDoc, mode: string, nodeIndex: number): Promise<void> {
        if (mode !== "story" || !(nodeIndex in STORY_FIXED_NODES)) return;
        const fixed = STORY_FIXED_NODES[nodeIndex];
        const saveKey = `/trackunlock/${fixed.songId}`;
        const userSave = await app.userSaveService.getSave(user);
        const currentVal = Number(userSave?.data?.get(saveKey) ?? 0);
        const nextVal = currentVal | fixed.unlockMask;
        if (nextVal !== currentVal) {
            await app.userSaveService.setSave(user, saveKey, nextVal);
            userSave?.data?.set(saveKey, nextVal);
        }
    }

    function refillHand(deck: RogueDeckCard[], targetHandSize: number): void {
        const currentHand = deck
            .filter((c) => c.zone === "hand")
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

        let needed = Math.max(0, targetHandSize - currentHand.length);
        while (needed > 0) {
            let drawPile = deck.filter((c) => c.zone === "draw");
            if (drawPile.length === 0) {
                const discardPile = deck.filter((c) => c.zone === "discard");
                if (discardPile.length === 0) break;
                for (const c of discardPile) {
                    c.zone = "draw";
                    delete c.position;
                }
                shuffleInPlace(discardPile);
                drawPile = discardPile;
            }
            const drawn = drawPile[0];
            drawn.zone = "hand";
            currentHand.push(drawn);
            needed--;
        }

        // Re-index hand positions 0..k-1
        currentHand.forEach((c, idx) => {
            c.position = idx;
        });
    }

    async function findUserRunOrThrow(user: UserDoc, playId: unknown): Promise<RogueRunDoc> {
        if (typeof playId !== "string" || !Types.ObjectId.isValid(playId)) {
            throw new RogueApiError(400, "INVALID_ARGUMENT");
        }
        const run = await RogueRun.findOne({ _id: playId, userId: user._id });
        if (!run) {
            throw new RogueApiError(404, "PLAY_NOT_FOUND");
        }
        return run;
    }

    async function finalizeRun(
        user: UserDoc,
        run: RogueRunDoc,
        outcome: "cleared" | "failed" | "abandoned",
        endReason: string,
    ) {
        const endedAt = nowSec();
        const pointsAwarded = Math.max(0, Math.floor(run.totalScore / 1000));
        const finalResult: RogueRunResult = {
            play_id: run.id,
            outcome,
            end_reason: endReason,
            final_score: run.totalScore,
            remaining_san: run.san,
            completed_node_count: run.completedNodeCount,
            points_awarded: pointsAwarded,
            ended_at: endedAt,
        };

        run.runStatus = "finished";
        run.outcome = outcome;
        run.currentNodeId = null;
        run.activeNode = null;
        run.finalResult = finalResult;
        run.markModified("activeNode");
        run.markModified("finalResult");
        await run.save();

        const rogue = ensureUserRogue(user);
        const updates: Record<string, unknown> = {
            "rogue.currentPlayId": null,
        };
        if (outcome === "cleared" && run.mode === "story") {
            updates["rogue.endlessUnlocked"] = true;
            rogue.endlessUnlocked = true;
        }
        if (run.mode === "story" && run.totalScore > (rogue.storyBestScore || 0)) {
            updates["rogue.storyBestScore"] = run.totalScore;
            rogue.storyBestScore = run.totalScore;
        }
        if (run.mode === "endless" && run.totalScore > (rogue.endlessBestScore || 0)) {
            updates["rogue.endlessBestScore"] = run.totalScore;
            rogue.endlessBestScore = run.totalScore;
        }

        const updatedUser = await User.findByIdAndUpdate(
            user._id,
            {
                $set: updates,
                ...(pointsAwarded > 0 ? { $inc: { "rogue.pointBalance": pointsAwarded } } : {}),
            },
            { new: true },
        );
        if (updatedUser?.rogue) {
            user.rogue = updatedUser.rogue;
        }
    }

    function rollRewardCards(count = 3): string[] {
        const pool = getConfigData().cards.filter(
            (c) =>
                c.enabled &&
                c.rarity !== "bad" &&
                !c.tags.includes("exclusive"),
        );
        // Rarity weights: common 50%, uncommon 35%, rare 15%
        const byRarity: Record<string, RogueCardConfig[]> = {
            common: pool.filter((c) => c.rarity === "common"),
            uncommon: pool.filter((c) => c.rarity === "uncommon"),
            rare: pool.filter((c) => c.rarity === "rare"),
        };

        const picked = new Set<string>();
        let guard = 0;
        while (picked.size < count && picked.size < pool.length && guard < 100) {
            guard++;
            const r = Math.random();
            const tier = r < 0.5 ? "common" : r < 0.85 ? "uncommon" : "rare";
            const candidates = (byRarity[tier].length > 0 ? byRarity[tier] : pool).filter(
                (c) => !picked.has(c.card_id),
            );
            if (candidates.length > 0) {
                picked.add(pickRandom(candidates).card_id);
            } else {
                const rem = pool.filter((c) => !picked.has(c.card_id));
                if (rem.length === 0) break;
                picked.add(pickRandom(rem).card_id);
            }
        }
        return Array.from(picked);
    }

    return {
        getRulesetId,

        getConfigResponse() {
            return {
                status: "OK",
                ...getConfigData(),
            };
        },

        async getPlayerInfo(user: UserDoc) {
            const rogue = ensureUserRogue(user);
            let currentPlayId: string | null = rogue.currentPlayId ?? null;
            if (currentPlayId) {
                const active = await RogueRun.findOne({
                    _id: currentPlayId,
                    userId: user._id,
                    runStatus: "active",
                }).select("_id");
                if (!active) {
                    currentPlayId = null;
                    await User.updateOne({ _id: user._id }, { $set: { "rogue.currentPlayId": null } });
                    rogue.currentPlayId = null;
                }
            }
            return {
                status: "OK",
                current_play_id: currentPlayId,
                endless_unlocked: Boolean(rogue.endlessUnlocked),
                point_balance: rogue.pointBalance ?? 0,
                story_best_score: rogue.storyBestScore ?? 0,
                endless_best_score: rogue.endlessBestScore ?? 0,
            };
        },

        async getSelectableSkinsResponse(user: UserDoc) {
            const { selectable_skin, party_options } = await getSelectableSkins(user);
            return {
                status: "OK",
                selectable_skin,
                party_options,
            };
        },

        async getShopResponse(user: UserDoc) {
            const rogue = ensureUserRogue(user);
            const shopData = app.gameDataService.getRogueData().shop;
            const pointBalance = rogue.pointBalance ?? 0;
            const exchangesMap = rogue.shopExchanges;
            const now = nowSec();

            const items = shopData.items.map((item) => {
                const exchangedCount =
                    exchangesMap instanceof Map
                        ? exchangesMap.get(item.product_id) ?? 0
                        : Number((exchangesMap as Record<string, number> | undefined)?.[item.product_id] ?? 0);
                const remainingCount = Math.max(0, item.max_count - exchangedCount);
                const owned =
                    item.type === "title"
                        ? user.owned.titles.some((t) => t.id === item.item_id)
                        : item.type === "bg"
                          ? user.owned.backgrounds.some((b) => b.id === item.item_id)
                          : false;
                const expired = item.expires_at !== null && item.expires_at <= now;

                let unavailableCode = "";
                if (!item.enabled || expired) {
                    unavailableCode = "UNAVAILABLE";
                } else if (owned) {
                    unavailableCode = "ITEM_ALREADY_OWNED";
                } else if (remainingCount <= 0) {
                    unavailableCode = "OUT_OF_STOCK";
                } else if (pointBalance < item.point_cost) {
                    unavailableCode = "INSUFFICIENT_POINTS";
                }

                return {
                    product_id: item.product_id,
                    expires_at: item.expires_at,
                    type: item.type,
                    item_id: item.item_id,
                    amount: item.amount,
                    point_cost: item.point_cost,
                    max_count: item.max_count,
                    enabled: item.enabled,
                    exchanged_count: exchangedCount,
                    remaining_count: remainingCount,
                    owned,
                    can_exchange: unavailableCode === "",
                    unavailable_code: unavailableCode,
                };
            });

            return {
                status: "OK",
                catalog_version: shopData.catalog_version,
                point_balance: pointBalance,
                items,
            };
        },

        async exchangeShopItem(
            user: UserDoc,
            body: { product_id?: unknown; catalog_version?: unknown; request_id?: unknown } | undefined,
        ) {
            if (
                !body ||
                typeof body.product_id !== "string" ||
                !body.product_id ||
                typeof body.catalog_version !== "string" ||
                !body.catalog_version ||
                typeof body.request_id !== "string" ||
                !body.request_id
            ) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            // Idempotent replay by (userId, requestId)
            const existing = await RogueShopExchange.findOne({
                userId: user._id,
                requestId: body.request_id,
            });
            if (existing) {
                return {
                    status: "OK",
                    exchange_id: existing.id,
                    request_id: existing.requestId,
                    product_id: existing.productId,
                    catalog_version: existing.catalogVersion,
                    reward: existing.reward,
                    points_spent: existing.pointsSpent,
                    point_balance: existing.pointBalance,
                    exchanged_count: existing.exchangedCount,
                    remaining_count: existing.remainingCount,
                    exchanged_at: existing.exchangedAt,
                };
            }

            const shopData = app.gameDataService.getRogueData().shop;
            if (body.catalog_version !== shopData.catalog_version) {
                throw new RogueApiError(409, "SHOP_UPDATED");
            }

            const item = shopData.items.find((it) => it.product_id === body.product_id);
            if (!item) {
                throw new RogueApiError(404, "PRODUCT_NOT_FOUND");
            }
            if (!item.enabled) {
                throw new RogueApiError(409, "UNAVAILABLE");
            }
            if (item.expires_at !== null && item.expires_at <= nowSec()) {
                throw new RogueApiError(409, "ITEM_EXPIRED");
            }

            const owned =
                item.type === "title"
                    ? user.owned.titles.some((t) => t.id === item.item_id)
                    : item.type === "bg"
                      ? user.owned.backgrounds.some((b) => b.id === item.item_id)
                      : false;
            if (owned) {
                throw new RogueApiError(409, "ITEM_ALREADY_OWNED");
            }

            const rogue = ensureUserRogue(user);
            const exchangedBefore =
                rogue.shopExchanges instanceof Map
                    ? rogue.shopExchanges.get(item.product_id) ?? 0
                    : Number((rogue.shopExchanges as Record<string, number> | undefined)?.[item.product_id] ?? 0);
            if (exchangedBefore >= item.max_count) {
                throw new RogueApiError(409, "OUT_OF_STOCK");
            }

            const balanceBefore = rogue.pointBalance ?? 0;
            if (balanceBefore < item.point_cost) {
                throw new RogueApiError(409, "INSUFFICIENT_POINTS");
            }

            // Deduct points atomically with guard
            const updatedUser = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    "rogue.pointBalance": { $gte: item.point_cost },
                },
                {
                    $inc: {
                        "rogue.pointBalance": -item.point_cost,
                        [`rogue.shopExchanges.${item.product_id}`]: 1,
                    },
                },
                { new: true },
            );
            if (!updatedUser) {
                throw new RogueApiError(409, "INSUFFICIENT_POINTS");
            }
            user.rogue = updatedUser.rogue;

            if (item.type === "title") {
                await app.userService.addOwnedItem(user, "titles", item.item_id, false);
            } else if (item.type === "bg") {
                await app.userService.addOwnedItem(user, "backgrounds", item.item_id, false);
            } else if (item.type === "dp" || item.type === "ac" || item.type === "navi") {
                await app.userService.addEconomy(user, item.type, item.amount);
            }

            const exchangedCount = exchangedBefore + 1;
            const remainingCount = Math.max(0, item.max_count - exchangedCount);
            const newBalance = updatedUser.rogue.pointBalance;
            const exchangedAt = nowSec();
            const reward = {
                type: item.type,
                item_id: item.item_id,
                amount: item.amount,
            };

            const record = await RogueShopExchange.create({
                userId: user._id,
                requestId: body.request_id,
                productId: item.product_id,
                catalogVersion: shopData.catalog_version,
                reward,
                pointsSpent: item.point_cost,
                pointBalance: newBalance,
                exchangedCount,
                remainingCount,
                exchangedAt,
            });

            return {
                status: "OK",
                exchange_id: record.id,
                request_id: record.requestId,
                product_id: record.productId,
                catalog_version: record.catalogVersion,
                reward,
                points_spent: item.point_cost,
                point_balance: newBalance,
                exchanged_count: exchangedCount,
                remaining_count: remainingCount,
                exchanged_at: exchangedAt,
            };
        },

        async getCurrentPlay(user: UserDoc, playId?: string) {
            let run: RogueRunDoc | null = null;
            if (playId && playId.length > 0) {
                run = await findUserRunOrThrow(user, playId);
            } else {
                const rogue = ensureUserRogue(user);
                if (rogue.currentPlayId && Types.ObjectId.isValid(rogue.currentPlayId)) {
                    run = await RogueRun.findOne({
                        _id: rogue.currentPlayId,
                        userId: user._id,
                        runStatus: "active",
                    });
                }
                if (!run) {
                    run = await RogueRun.findOne({ userId: user._id, runStatus: "active" }).sort({ createdAt: -1 });
                }
            }

            return {
                status: "OK",
                current_play: run ? buildRunView(run) : null,
            };
        },

        async getDeck(
            user: UserDoc,
            query: { play_id?: string; offset?: string; limit?: string; zone?: string },
        ) {
            const run = await findUserRunOrThrow(user, query.play_id);
            const offset = query.offset !== undefined ? Number.parseInt(query.offset, 10) : 0;
            const limit = query.limit !== undefined ? Number.parseInt(query.limit, 10) : 100;
            if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit <= 0 || limit > 100) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }
            const zone = query.zone;
            const validZones = new Set(["draw", "hand", "in_play", "discard", "exhaust"]);
            if (zone !== undefined && zone !== "" && !validZones.has(zone)) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const deck = (run.deck || []) as RogueDeckCard[];
            const filtered = zone ? deck.filter((c) => c.zone === zone) : deck;
            const page = filtered
                .slice(offset, offset + limit)
                .map((c) => formatDeckCard(c, c.zone === "hand"));

            return {
                status: "OK",
                play_id: run.id,
                offset,
                limit,
                total: filtered.length,
                cards: page,
            };
        },

        async getPlayNodes(
            user: UserDoc,
            query: { play_id?: string; offset?: string; limit?: string; node_id?: string },
        ) {
            const run = await findUserRunOrThrow(user, query.play_id);
            const offset = query.offset !== undefined ? Number.parseInt(query.offset, 10) : 0;
            const limit = query.limit !== undefined ? Number.parseInt(query.limit, 10) : 100;
            if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit <= 0 || limit > 100) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const allNodes: RogueNodeView[] = [...((run.nodes || []) as RogueNodeView[])];
            const active = run.activeNode as RogueNodeView | null;
            if (active && !allNodes.some((n) => n.node.node_id === active.node.node_id)) {
                allNodes.push(active);
            }

            const nodeIdFilter = query.node_id;
            const filtered =
                nodeIdFilter && nodeIdFilter.length > 0
                    ? allNodes.filter((n) => n.node.node_id === nodeIdFilter)
                    : allNodes;

            const page = filtered.slice(offset, offset + limit).map(sanitizeNodeView);
            return {
                status: "OK",
                play_id: run.id,
                offset,
                limit,
                total: filtered.length,
                nodes: page,
            };
        },

        async getPlayResult(user: UserDoc, query: { play_id?: string }) {
            const run = await findUserRunOrThrow(user, query.play_id);
            return {
                status: "OK",
                play_id: run.id,
                run_status: run.runStatus,
                final_result: run.finalResult ?? null,
            };
        },

        async startPlay(
            user: UserDoc,
            body: { mode?: unknown; difficulty?: unknown; party?: unknown } | undefined,
        ) {
            const rogueData = app.gameDataService.getRogueData();
            const config = rogueData.config;

            if (
                !body ||
                typeof body.mode !== "string" ||
                typeof body.difficulty !== "number" ||
                !Number.isInteger(body.difficulty) ||
                !Array.isArray(body.party)
            ) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            if (
                !config.enabled_modes.includes(body.mode) ||
                (body.mode === "endless" && !ensureUserRogue(user).endlessUnlocked)
            ) {
                throw new RogueApiError(409, "MODE_NOT_ENABLED");
            }
            if (!config.difficulties.includes(body.difficulty)) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const existingActive = await RogueRun.findOne({ userId: user._id, runStatus: "active" });
            if (existingActive) {
                throw new RogueApiError(409, "ACTIVE_PLAY_EXISTS");
            }

            if (body.party.length !== 3) {
                throw new RogueApiError(400, "INVALID_PARTY");
            }

            const { selectable_skin } = await getSelectableSkins(user);
            const seenChars = new Set<string>();
            const party: RoguePartyMember[] = [];
            let maxSan = config.base_max_san;

            for (const entry of body.party) {
                if (
                    !entry ||
                    typeof entry !== "object" ||
                    typeof (entry as { character_id?: unknown }).character_id !== "string" ||
                    typeof (entry as { skin_id?: unknown }).skin_id !== "string"
                ) {
                    throw new RogueApiError(400, "INVALID_PARTY");
                }
                const { character_id, skin_id } = entry as { character_id: string; skin_id: string };
                if (seenChars.has(character_id)) {
                    throw new RogueApiError(400, "INVALID_PARTY");
                }
                const allowed = selectable_skin[character_id];
                if (!allowed || !allowed.includes(skin_id)) {
                    throw new RogueApiError(403, "SKIN_NOT_SELECTABLE");
                }
                const skinCfg = config.skins.find(
                    (s) => s.character_id === character_id && s.skin_id === skin_id,
                );
                if (!skinCfg) {
                    throw new RogueApiError(403, "SKIN_NOT_SELECTABLE");
                }

                seenChars.add(character_id);
                maxSan += skinCfg.san_max_delta;
                party.push({
                    character_id,
                    skin_id,
                    initial_card_id: rogueData.skin_initial_cards[skin_id] ?? `card_${character_id}_original`,
                });
            }

            maxSan = Math.max(config.san_unit, maxSan);

            // Build 15-card starter deck (3 party exclusives + 12 starter cards)
            const deck: RogueDeckCard[] = [];
            for (const member of party) {
                deck.push({
                    card_instance_id: newHexId(),
                    card_id: member.initial_card_id,
                    zone: "draw",
                });
            }
            for (const starter of BASE_STARTER_DECK) {
                for (let i = 0; i < starter.count; i++) {
                    deck.push({
                        card_instance_id: newHexId(),
                        card_id: starter.card_id,
                        zone: "draw",
                    });
                }
            }
            shuffleInPlace(deck);

            const nodeMap = generateStoryNodeMap();

            const run = await RogueRun.create({
                userId: user._id,
                rulesetId: config.ruleset_id,
                mode: body.mode,
                difficulty: body.difficulty,
                party,
                runStatus: "active",
                san: maxSan,
                maxSan,
                totalScore: 0,
                currentNodeIndex: 1,
                currentNodeId: null,
                lastClosedNodeId: null,
                completedNodeCount: 0,
                outcome: null,
                nodeMap,
                deck,
                globalBuffs: [],
                activeNode: null,
                nodes: [],
                lastNodeResult: null,
                finalResult: null,
                usedChartIds: [],
            });

            await User.updateOne(
                { _id: user._id },
                { $set: { "rogue.currentPlayId": run.id } },
            );
            ensureUserRogue(user).currentPlayId = run.id;

            return {
                status: "OK",
                ...buildRunView(run),
            };
        },

        async enterNode(
            user: UserDoc,
            body: { play_id?: unknown; node_index?: unknown } | undefined,
        ) {
            if (!body || typeof body.node_index !== "number" || !Number.isInteger(body.node_index) || body.node_index < 1) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }
            const run = await findUserRunOrThrow(user, body.play_id);
            if (run.runStatus !== "active" || run.activeNode !== null) {
                throw new RogueApiError(409, "STATE_CONFLICT");
            }

            const nodeMap = (run.nodeMap || []) as RogueNodeMapEntry[];
            if (body.node_index > nodeMap.length) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }
            if (body.node_index !== run.currentNodeIndex) {
                throw new RogueApiError(409, "STATE_CONFLICT");
            }

            const mapEntry = nodeMap[body.node_index - 1];
            const deck = (run.deck || []) as RogueDeckCard[];
            refillHand(deck, getConfigData().hand_refill_target);

            const { chart_id, chart_base_score } = await pickChartForNode(
                user,
                run.mode,
                run.difficulty,
                mapEntry.node_index,
                mapEntry.node_type,
                run.usedChartIds || [],
            );
            const nodeId = newHexId();
            const minPlayCount =
                mapEntry.node_type === "boss" ? 3 : mapEntry.node_type === "hard" ? 2 : 1;
            const storyId =
                mapEntry.node_type === "boss"
                    ? "example_story_09"
                    : mapEntry.node_type === "hard"
                      ? mapEntry.node_index === 3
                          ? "example_story_03"
                          : "example_story_06"
                      : "example_story_01";

            const node: RogueGameNode = {
                node_id: nodeId,
                node_index: mapEntry.node_index,
                node_type: mapEntry.node_type,
                story_id: storyId,
                chart_id,
                chart_base_score,
                min_play_count: minPlayCount,
                node_buffs: [...mapEntry.node_buffs],
                icon_ids: [...mapEntry.icon_ids],
            };

            const activeNode: RogueNodeView = {
                node,
                node_progress: {
                    node_id: nodeId,
                    phase: "preparing",
                    outcome: null,
                },
                card_settlement: null,
                play_start_snapshot: null,
                current_attempt: null,
                node_result: null,
                reward: null,
            };

            run.currentNodeId = nodeId;
            run.activeNode = activeNode;
            run.usedChartIds = [...(run.usedChartIds || []), chart_id];
            run.markModified("deck");
            run.markModified("activeNode");
            await run.save();

            return {
                status: "OK",
                ...buildRunView(run),
            };
        },

        async settleCards(
            user: UserDoc,
            body: { play_id?: unknown; node_id?: unknown; card_instance_ids?: unknown } | undefined,
        ) {
            if (
                !body ||
                typeof body.node_id !== "string" ||
                !Array.isArray(body.card_instance_ids) ||
                body.card_instance_ids.length === 0 ||
                !body.card_instance_ids.every((id): id is string => typeof id === "string")
            ) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const run = await findUserRunOrThrow(user, body.play_id);
            const active = run.activeNode as RogueNodeView | null;
            if (
                run.runStatus !== "active" ||
                !active ||
                active.node.node_id !== body.node_id ||
                active.node_progress.phase !== "preparing"
            ) {
                throw new RogueApiError(409, "STATE_CONFLICT");
            }

            const uniqueIds = new Set(body.card_instance_ids);
            if (
                uniqueIds.size !== body.card_instance_ids.length ||
                body.card_instance_ids.length < active.node.min_play_count
            ) {
                throw new RogueApiError(400, "INVALID_CARDS");
            }

            const deck = (run.deck || []) as RogueDeckCard[];
            const cardMap = getCardMap();
            const nodeBuffMap = getNodeBuffMap();

            const handBefore = getOrderedHand(deck);
            const deckById = new Map<string, RogueDeckCard>();
            for (const c of deck) {
                deckById.set(c.card_instance_id, c);
            }

            // Validate every submitted card is currently in hand
            const selectedInstances: {
                instance: RogueDeckCard;
                config: RogueCardConfig;
                playOrder: number;
                handPosition: number;
            }[] = [];

            for (let i = 0; i < body.card_instance_ids.length; i++) {
                const instId = body.card_instance_ids[i];
                const inst = deckById.get(instId);
                if (!inst || inst.zone !== "hand") {
                    throw new RogueApiError(400, "INVALID_CARDS");
                }
                const cfg = cardMap.get(inst.card_id);
                if (!cfg) {
                    throw new RogueApiError(400, "INVALID_CARDS");
                }
                selectedInstances.push({
                    instance: inst,
                    config: cfg,
                    playOrder: i,
                    handPosition: inst.position ?? i,
                });
            }

            // Move selected cards from hand -> in_play
            for (const sel of selectedInstances) {
                sel.instance.zone = "in_play";
                delete sel.instance.position;
            }

            // Order by settlement_priority DESC, then playOrder ASC
            const settlementOrdered = [...selectedInstances].sort(
                (a, b) =>
                    b.config.settlement_priority - a.config.settlement_priority ||
                    a.playOrder - b.playOrder,
            );
            const settlementOrderMap = new Map<string, number>();
            settlementOrdered.forEach((s, idx) => {
                settlementOrderMap.set(s.instance.card_instance_id, idx);
            });

            const playedCards: RoguePlayedCardSnapshot[] = selectedInstances.map((s) => ({
                card_instance_id: s.instance.card_instance_id,
                card_id: s.instance.card_id,
                tags: [...s.config.tags],
                rarity: s.config.rarity,
                play_order: s.playOrder,
                hand_position: s.handPosition,
                settlement_priority: s.config.settlement_priority,
                settlement_order: settlementOrderMap.get(s.instance.card_instance_id)!,
            }));

            const sanBefore = run.san;
            let currentSan = run.san;
            const suppressionState = new Map<string, "effects_only" | "all_effects">();
            const destinationOverride = new Map<string, RogueZone>();
            const suppressionResults: RogueSettlementCardOp[] = [];
            const cardChanges: RogueSettlementCardOp[] = [];
            const sanChanges: RogueSanChange[] = [];
            const pendingConditions: RoguePendingCondition[] = [];
            const pendingFinishEffects: {
                card_instance_id: string;
                card_id: string;
                effect: RogueCardEffectConfig;
            }[] = [];

            const activeCardBuffs: RogueEffectiveCardBuff[] = [];
            const protectionEffects: RogueEffectiveCardBuff[] = [];
            const iconIds: string[] = [...active.node.icon_ids];
            const addIcon = (id: string) => {
                if (id && !iconIds.includes(id)) iconIds.push(id);
            };

            const timingDeltas: RogueTimingWindowDeltas = {
                decrypted_plus_delta_ms: 0,
                decrypted_delta_ms: 0,
                received_delta_ms: 0,
            };
            const judgmentDamage = { ...BASE_JUDGMENT_DAMAGE };

            // Apply node_buffs to timing_window_deltas & judgment_damage
            for (const buffId of active.node.node_buffs) {
                const nb = nodeBuffMap.get(buffId);
                if (!nb) continue;
                if (nb.effect_id === "node_buff_time" && nb.params.length >= 3) {
                    timingDeltas.decrypted_plus_delta_ms = roundDecimal(
                        timingDeltas.decrypted_plus_delta_ms - Number(nb.params[0] || 0),
                    );
                    timingDeltas.decrypted_delta_ms = roundDecimal(
                        timingDeltas.decrypted_delta_ms - Number(nb.params[1] || 0),
                    );
                    timingDeltas.received_delta_ms = roundDecimal(
                        timingDeltas.received_delta_ms - Number(nb.params[2] || 0),
                    );
                } else if (nb.effect_id === "node_buff_san_judgement" && nb.params.length >= 3) {
                    // params: [decrypted_delta, received_delta, lost_delta] (negative values add damage)
                    judgmentDamage.decrypted_count += Math.max(0, -Number(nb.params[0] || 0));
                    judgmentDamage.received_count += Math.max(0, -Number(nb.params[1] || 0));
                    judgmentDamage.lost_count += Math.max(0, -Number(nb.params[2] || 0));
                }
            }

            const applySanDelta = (
                delta: number,
                sourceInstanceId: string,
                sourceEffectId?: string,
                recordZero = false,
            ) => {
                const before = currentSan;
                const after = Math.max(0, Math.min(run.maxSan, before + delta));
                const actual = after - before;
                currentSan = after;
                if (actual !== 0 || recordZero) {
                    const entry: RogueSanChange = {
                        source_card_instance_id: sourceInstanceId,
                        before,
                        after,
                        delta: actual,
                    };
                    if (sourceEffectId) entry.source_effect_id = sourceEffectId;
                    sanChanges.push(entry);
                }
            };

            const generateCardInZone = (
                sourceInstanceId: string,
                cardId: string,
                toZone: RogueZone,
                count: number,
            ) => {
                const createdIds: string[] = [];
                for (let k = 0; k < count; k++) {
                    const instId = newHexId();
                    deck.push({
                        card_instance_id: instId,
                        card_id: cardId,
                        zone: toZone,
                    });
                    createdIds.push(instId);
                }
                if (createdIds.length > 0) {
                    cardChanges.push({
                        operation: "generate_card",
                        source_card_instance_id: sourceInstanceId,
                        target_card_instance_ids: createdIds,
                        card_id: cardId,
                        to_zone: toZone,
                    });
                }
            };

            // Track per-card score contributions
            const contribBase = new Map<string, number>();
            const contribMult = new Map<string, number>();

            // Phase 1: Execute settlement in priority order
            for (const sel of settlementOrdered) {
                const instId = sel.instance.card_instance_id;
                const cfg = sel.config;
                const suppressed = suppressionState.get(instId) ?? null;

                // Base card score & multiplier unless all_effects suppressed
                let myBase =
                    suppressed === "all_effects"
                        ? 0
                        : cfg.base_score + (sel.instance.preserved_base_score ?? 0);
                let myMult =
                    suppressed === "all_effects"
                        ? 0
                        : cfg.score_multiplier + (sel.instance.preserved_score_multiplier ?? 0);

                if (!suppressed) {
                    for (let eIdx = 0; eIdx < cfg.effects.length; eIdx++) {
                        const eff = cfg.effects[eIdx];
                        const params = eff.params || {};

                        // Suppression effects (priority 999 / 998)
                        if (
                            eff.effect_id === "buff_negative_invalid" ||
                            eff.effect_id === "buff_antivirus" ||
                            eff.effect_id === "buff_alkaid_original" ||
                            eff.effect_id === "buff_alkaid_child" ||
                            eff.effect_id === "buff_alkaid_child_awaken"
                        ) {
                            const targetTag = String(params.target_tag ?? "negative");
                            const mode = (params.mode === "effects_only" ? "effects_only" : "all_effects") as
                                | "effects_only"
                                | "all_effects";
                            const targetDest = (params.target_destination as RogueZone | undefined) ?? "discard";
                            const selection = String(params.selection ?? "random");
                            const count = Number(params.count ?? 1);

                            const eligible = settlementOrdered.filter(
                                (other) =>
                                    other.instance.card_instance_id !== instId &&
                                    other.config.tags.includes(targetTag) &&
                                    !suppressionState.has(other.instance.card_instance_id),
                            );
                            const chosen =
                                selection === "all" ? eligible : sampleWithoutReplacement(eligible, count);

                            const targetIds: string[] = [];
                            for (const t of chosen) {
                                const tid = t.instance.card_instance_id;
                                suppressionState.set(tid, mode);
                                destinationOverride.set(tid, targetDest);
                                targetIds.push(tid);
                            }

                            suppressionResults.push({
                                source_card_instance_id: instId,
                                source_effect_id: eff.effect_id,
                                target_card_instance_ids: targetIds,
                                mode,
                            });

                            if (typeof params.heal_amount === "number") {
                                applySanDelta(params.heal_amount, instId, undefined, true);
                            }
                            continue;
                        }

                        // Standard on_settle effects
                        if (eff.trigger === "on_settle") {
                            switch (eff.effect_id) {
                                case "buff_san_change":
                                case "buff_alkaid_spring": {
                                    applySanDelta(Number(params.amount ?? 0), instId, eff.effect_id);
                                    break;
                                }
                                case "buff_score_multiplier": {
                                    myMult = roundDecimal(myMult + Number(params.amount ?? 0));
                                    break;
                                }
                                case "buff_random_base_score": {
                                    const min = Number(params.minimum ?? 3000);
                                    const max = Number(params.maximum ?? 5000);
                                    myBase += randInt(min, max);
                                    break;
                                }
                                case "buff_random_score_multiplier": {
                                    const minSteps = Math.round(Number(params.minimum ?? 0.3) * 10);
                                    const maxSteps = Math.round(Number(params.maximum ?? 0.5) * 10);
                                    myMult = roundDecimal(myMult + randInt(minSteps, maxSteps) / 10);
                                    break;
                                }
                                case "buff_base_score": {
                                    const countCardId = String(params.count_card_id ?? "");
                                    const perCard = Number(params.base_score_per_card ?? 0);
                                    const matches = selectedInstances.filter(
                                        (x) => x.instance.card_id === countCardId,
                                    ).length;
                                    myBase += matches * perCard;
                                    break;
                                }
                                case "buff_para_original": {
                                    generateCardInZone(
                                        instId,
                                        String(params.card_id ?? "card_overheat"),
                                        (params.destination as RogueZone) ?? "discard",
                                        Number(params.count ?? 1),
                                    );
                                    break;
                                }
                                case "buff_para_child": {
                                    const remHand = deck.filter((c) => c.zone === "hand");
                                    const movedIds: string[] = [];
                                    for (const h of remHand) {
                                        h.zone = "discard";
                                        delete h.position;
                                        movedIds.push(h.card_instance_id);
                                    }
                                    if (movedIds.length > 0) {
                                        cardChanges.push({
                                            operation: "recycle",
                                            source_card_instance_id: instId,
                                            source_effect_id: eff.effect_id,
                                            target_card_instance_ids: movedIds,
                                            from_zone: "hand",
                                            to_zone: "discard",
                                        });
                                    }
                                    myBase += movedIds.length * Number(params.base_score_per_card ?? 1000);
                                    break;
                                }
                                case "buff_para_child_awaken": {
                                    const remHand = deck.filter((c) => c.zone === "hand");
                                    const movedIds: string[] = [];
                                    for (const h of remHand) {
                                        h.zone = "discard";
                                        delete h.position;
                                        movedIds.push(h.card_instance_id);
                                    }
                                    if (movedIds.length > 0) {
                                        cardChanges.push({
                                            operation: "recycle",
                                            source_card_instance_id: instId,
                                            source_effect_id: eff.effect_id,
                                            target_card_instance_ids: movedIds,
                                            from_zone: "hand",
                                            to_zone: "discard",
                                        });
                                    }
                                    myMult = roundDecimal(
                                        myMult + movedIds.length * Number(params.multiplier_per_card ?? 0.1),
                                    );
                                    break;
                                }
                                case "buff_para_summer": {
                                    const targetTag = String(params.target_tag ?? "negative");
                                    const newCardId = String(params.new_card_id ?? "card_overheat");
                                    const handNegs = deck.filter(
                                        (c) =>
                                            c.zone === "hand" &&
                                            cardMap.get(c.card_id)?.tags.includes(targetTag),
                                    );
                                    const picked = sampleWithoutReplacement(handNegs, Number(params.count ?? 1));
                                    for (const target of picked) {
                                        const oldCfg = cardMap.get(target.card_id);
                                        if (params.preserve_score_modifiers && oldCfg) {
                                            target.preserved_base_score =
                                                (target.preserved_base_score ?? 0) + oldCfg.base_score;
                                            target.preserved_score_multiplier = roundDecimal(
                                                (target.preserved_score_multiplier ?? 0) + oldCfg.score_multiplier,
                                            );
                                        }
                                        target.card_id = newCardId;
                                        cardChanges.push({
                                            operation: "transform",
                                            source_card_instance_id: instId,
                                            source_effect_id: eff.effect_id,
                                            target_card_instance_ids: [target.card_instance_id],
                                            card_id: newCardId,
                                        });
                                    }
                                    break;
                                }
                                case "buff_para_spring": {
                                    const targetRarity = String(params.target_rarity ?? "rare");
                                    const step = Math.max(1, Number(params.count_step ?? 1));
                                    const per = Number(params.base_score_per_card ?? 1000);
                                    const count = selectedInstances.filter(
                                        (x) =>
                                            x.instance.card_instance_id !== instId &&
                                            x.config.rarity === targetRarity,
                                    ).length;
                                    myBase += Math.floor(count / step) * per;
                                    break;
                                }
                                case "buff_para_update": {
                                    const zones = new Set(
                                        (params.source_zones as string[] | undefined) ?? ["hand", "draw", "discard"],
                                    );
                                    const targetTag = String(params.target_tag ?? "negative");
                                    const targets = deck.filter(
                                        (c) =>
                                            zones.has(c.zone) &&
                                            cardMap.get(c.card_id)?.tags.includes(targetTag),
                                    );
                                    for (const t of targets) {
                                        const fromZone = t.zone;
                                        t.zone = "exhaust";
                                        delete t.position;
                                        cardChanges.push({
                                            operation: "destroy_recycle",
                                            source_card_instance_id: instId,
                                            source_effect_id: eff.effect_id,
                                            target_card_instance_ids: [t.card_instance_id],
                                            from_zone: fromZone,
                                            to_zone: "exhaust",
                                        });
                                    }
                                    if (targets.length >= Number(params.heal_minimum_count ?? 3)) {
                                        applySanDelta(Number(params.heal_amount ?? 200000), instId, eff.effect_id);
                                    }
                                    break;
                                }
                                case "buff_para_cd01": {
                                    const cid = String(params.card_id ?? "card_hard_drive_damage");
                                    const perZone = Number(params.count_per_zone ?? 1);
                                    const dests = (params.destinations as RogueZone[] | undefined) ?? [
                                        "draw",
                                        "discard",
                                    ];
                                    for (const d of dests) {
                                        generateCardInZone(instId, cid, d, perZone);
                                    }
                                    break;
                                }
                                case "buff_para_lumen": {
                                    const countZone = String(params.count_zone ?? "exhaust");
                                    const step = Math.max(1, Number(params.count_step ?? 1));
                                    const per = Number(params.multiplier_per_card ?? 0.1);
                                    const count = deck.filter((c) => c.zone === countZone).length;
                                    myMult = roundDecimal(myMult + Math.floor(count / step) * per);
                                    break;
                                }
                                case "buff_para_pledge": {
                                    applySanDelta(Number(params.heal_amount ?? 100000), instId, eff.effect_id);
                                    const countZone = String(params.count_zone ?? "exhaust");
                                    const step = Math.max(1, Number(params.count_step ?? 2));
                                    const per = Number(params.multiplier_per_card ?? 0.1);
                                    const count = deck.filter((c) => c.zone === countZone).length;
                                    myMult = roundDecimal(myMult + Math.floor(count / step) * per);
                                    break;
                                }
                                case "buff_para_guitarvocals": {
                                    const targetTag = String(params.target_tag ?? "negative");
                                    const others = selectedInstances.filter(
                                        (x) => x.instance.card_instance_id !== instId,
                                    );
                                    const matching = others.filter((x) => x.config.tags.includes(targetTag)).length;
                                    const allMatching = others.length > 0 && matching === others.length;
                                    const factor = allMatching ? Number(params.all_matching_factor ?? 2) : 1;
                                    myBase += matching * Number(params.base_score_per_card ?? 1000) * factor;
                                    break;
                                }
                                case "buff_para_winter": {
                                    destinationOverride.set(instId, (params.destination as RogueZone) ?? "draw");
                                    break;
                                }
                                case "buff_para_idol": {
                                    const targetTag = String(params.target_tag ?? "negative");
                                    const step = Math.max(1, Number(params.count_step ?? 1));
                                    const matching = selectedInstances.filter(
                                        (x) =>
                                            x.instance.card_instance_id !== instId &&
                                            x.config.tags.includes(targetTag),
                                    ).length;
                                    const heal = Math.floor(matching / step) * Number(params.heal_per_card ?? 50000);
                                    if (heal > 0) applySanDelta(heal, instId, eff.effect_id);
                                    break;
                                }
                                case "buff_alkaid_summer": {
                                    const targetTag = String(params.target_tag ?? "negative");
                                    const step = Math.max(1, Number(params.count_step ?? 1));
                                    const matching = selectedInstances.filter(
                                        (x) =>
                                            x.instance.card_instance_id !== instId &&
                                            x.config.tags.includes(targetTag),
                                    ).length;
                                    myMult = roundDecimal(
                                        myMult + Math.floor(matching / step) * Number(params.multiplier_per_card ?? 0.1),
                                    );
                                    break;
                                }
                                case "buff_alkaid_universe": {
                                    const countZone = String(params.count_zone ?? "exhaust");
                                    const step = Math.max(1, Number(params.count_step ?? 1));
                                    const count = deck.filter((c) => c.zone === countZone).length;
                                    myBase += Math.floor(count / step) * Number(params.base_score_per_card ?? 1500);
                                    break;
                                }
                                case "buff_alkaid_update": {
                                    const zones = new Set(
                                        (params.source_zones as string[] | undefined) ?? ["hand", "draw", "discard"],
                                    );
                                    const targetTag = String(params.target_tag ?? "negative");
                                    const targets = deck.filter(
                                        (c) =>
                                            zones.has(c.zone) &&
                                            cardMap.get(c.card_id)?.tags.includes(targetTag),
                                    );
                                    for (const t of targets) {
                                        const fromZone = t.zone;
                                        t.zone = "exhaust";
                                        delete t.position;
                                        cardChanges.push({
                                            operation: "destroy_recycle",
                                            source_card_instance_id: instId,
                                            source_effect_id: eff.effect_id,
                                            target_card_instance_ids: [t.card_instance_id],
                                            from_zone: fromZone,
                                            to_zone: "exhaust",
                                        });
                                    }
                                    generateCardInZone(
                                        instId,
                                        String(params.generated_card_id ?? "card_overheat"),
                                        (params.destination as RogueZone) ?? "draw",
                                        Number(params.generated_count ?? 3),
                                    );
                                    break;
                                }
                                case "buff_log_universe": {
                                    const src = String(params.source_zone ?? "exhaust");
                                    const dst = (params.destination as RogueZone) ?? "draw";
                                    const maxCount = Number(params.maximum_count ?? 2);
                                    const exhaustCards = deck.filter((c) => c.zone === src);
                                    const chosen = sampleWithoutReplacement(exhaustCards, maxCount);
                                    const returnedIds: string[] = [];
                                    for (const c of chosen) {
                                        c.zone = dst;
                                        delete c.position;
                                        returnedIds.push(c.card_instance_id);
                                    }
                                    if (returnedIds.length > 0) {
                                        cardChanges.push({
                                            operation: "recycle",
                                            source_card_instance_id: instId,
                                            source_effect_id: eff.effect_id,
                                            target_card_instance_ids: returnedIds,
                                            from_zone: src,
                                            to_zone: dst,
                                        });
                                    }
                                    break;
                                }
                                case "buff_yun_original":
                                case "buff_yun_awaken": {
                                    const others = selectedInstances.filter(
                                        (x) => x.instance.card_instance_id !== instId,
                                    );
                                    const hasNeg = others.some((x) => x.config.tags.includes("negative"));
                                    const hasNonNeg = others.some((x) => !x.config.tags.includes("negative"));
                                    if (hasNeg && hasNonNeg) {
                                        if (eff.effect_id === "buff_yun_original") {
                                            myBase += Number(params.amount ?? 2000);
                                        } else {
                                            myMult = roundDecimal(myMult + Number(params.amount ?? 0.2));
                                        }
                                    }
                                    break;
                                }
                                case "buff_amara_original":
                                case "buff_amara_awaken": {
                                    const targetTag = String(params.target_tag ?? "exclusive");
                                    const req = Number(params.required_other_exclusive_count ?? 0);
                                    const count = selectedInstances.filter(
                                        (x) =>
                                            x.instance.card_instance_id !== instId &&
                                            x.config.tags.includes(targetTag),
                                    ).length;
                                    if (count === req) {
                                        if (eff.effect_id === "buff_amara_original") {
                                            myBase += Number(params.amount ?? 3000);
                                        } else {
                                            myMult = roundDecimal(myMult + Number(params.amount ?? 0.3));
                                        }
                                    }
                                    break;
                                }
                                case "buff_roxia_original": {
                                    const step = Math.max(1, Number(params.count_step ?? 5));
                                    myBase += Math.floor(deck.length / step) * Number(params.base_score_per_step ?? 1000);
                                    break;
                                }
                                case "buff_roxia_awaken": {
                                    const step = Math.max(1, Number(params.count_step ?? 5));
                                    myMult = roundDecimal(
                                        myMult + Math.floor(deck.length / step) * Number(params.multiplier_per_step ?? 0.1),
                                    );
                                    break;
                                }
                                case "buff_corian_original": {
                                    if (active.node.node_type === "normal") {
                                        myBase += Number(params.normal_base_score ?? 1000);
                                    } else if (active.node.node_type === "hard") {
                                        myMult = roundDecimal(myMult + Number(params.hard_multiplier ?? 0.1));
                                    } else if (active.node.node_type === "boss") {
                                        applySanDelta(Number(params.boss_heal_amount ?? 100000), instId, eff.effect_id);
                                    }
                                    break;
                                }
                                case "buff_enf90_default": {
                                    const targetTag = String(params.target_tag ?? "exclusive");
                                    const minOther = Number(params.minimum_other_exclusive_count ?? 3);
                                    const count = selectedInstances.filter(
                                        (x) =>
                                            x.instance.card_instance_id !== instId &&
                                            x.config.tags.includes(targetTag),
                                    ).length;
                                    if (count < minOther) {
                                        const genList =
                                            (params.generated_cards as { card_id: string; count: number }[] | undefined) ??
                                            [];
                                        const dst = (params.destination as RogueZone) ?? "draw";
                                        for (const g of genList) {
                                            generateCardInZone(instId, g.card_id, dst, g.count);
                                        }
                                    }
                                    break;
                                }
                                case "buff_varbo_default": {
                                    sel.instance.use_count = (sel.instance.use_count ?? 0) + 1;
                                    const growth = Number(params.base_score_growth_per_use ?? 1000);
                                    const uses = params.apply_growth_on_current_use
                                        ? sel.instance.use_count
                                        : sel.instance.use_count - 1;
                                    myBase += uses * growth;
                                    break;
                                }
                                default:
                                    break;
                            }
                        } else if (eff.trigger === "during_play" || eff.trigger === "passive" || eff.trigger === "on_play_start") {
                            const effBuff: RogueEffectiveCardBuff = {
                                source_card_instance_id: instId,
                                card_id: cfg.card_id,
                                effect_index: eIdx,
                                effect_id: eff.effect_id,
                                params: eff.params,
                                trigger: eff.trigger,
                                activation_scope: eff.activation_scope,
                                effect_category: eff.effect_category,
                            };
                            activeCardBuffs.push(effBuff);
                            for (const ic of resolveCardIconIds(cfg)) addIcon(ic);

                            if (eff.effect_id === "buff_time") {
                                timingDeltas.decrypted_plus_delta_ms = roundDecimal(
                                    timingDeltas.decrypted_plus_delta_ms + Number(params.decrypted_plus_delta_ms ?? 0),
                                );
                                timingDeltas.decrypted_delta_ms = roundDecimal(
                                    timingDeltas.decrypted_delta_ms + Number(params.decrypted_delta_ms ?? 0),
                                );
                                timingDeltas.received_delta_ms = roundDecimal(
                                    timingDeltas.received_delta_ms + Number(params.received_delta_ms ?? 0),
                                );
                            } else if (eff.effect_id === "buff_san_judgement" || eff.effect_id === "buff_flora_default") {
                                const jd = (params.judgment_deltas as Record<string, number> | undefined) ?? {};
                                judgmentDamage.decrypted_plus_count = Math.max(
                                    0,
                                    judgmentDamage.decrypted_plus_count - Number(jd.decrypted_plus_count ?? 0),
                                );
                                judgmentDamage.decrypted_count = Math.max(
                                    0,
                                    judgmentDamage.decrypted_count - Number(jd.decrypted_count ?? 0),
                                );
                                judgmentDamage.received_count = Math.max(
                                    0,
                                    judgmentDamage.received_count - Number(jd.received_count ?? 0),
                                );
                                judgmentDamage.lost_count = Math.max(
                                    0,
                                    judgmentDamage.lost_count - Number(jd.lost_count ?? 0),
                                );
                                if (eff.effect_id === "buff_flora_default") {
                                    const condTag = String(params.condition_tag ?? "negative");
                                    const negCount = selectedInstances.filter(
                                        (x) =>
                                            x.instance.card_instance_id !== instId &&
                                            x.config.tags.includes(condTag),
                                    ).length;
                                    myBase += negCount * Number(params.base_score_per_negative_card ?? 4000);
                                }
                            } else if (eff.effect_id === "buff_no_death") {
                                protectionEffects.push(effBuff);
                            } else if (eff.effect_id === "buff_corian_sweet") {
                                // Also has FC bonus evaluated on_finish
                                pendingConditions.push({
                                    card_instance_id: instId,
                                    effect_id: eff.effect_id,
                                    condition: "fc",
                                });
                                pendingFinishEffects.push({
                                    card_instance_id: instId,
                                    card_id: cfg.card_id,
                                    effect: eff,
                                });
                            }
                        } else if (eff.trigger === "on_finish") {
                            for (const ic of resolveCardIconIds(cfg)) addIcon(ic);
                            const cond =
                                typeof params.condition === "string"
                                    ? params.condition
                                    : eff.effect_id === "buff_log_summer"
                                      ? "fc_or_ad"
                                      : eff.effect_id === "buff_yun_summer"
                                        ? "net_san_loss"
                                        : "finish";
                            pendingConditions.push({
                                card_instance_id: instId,
                                effect_id: eff.effect_id,
                                condition: cond,
                            });
                            pendingFinishEffects.push({
                                card_instance_id: instId,
                                card_id: cfg.card_id,
                                effect: eff,
                            });
                        }
                    }
                }

                contribBase.set(instId, myBase);
                contribMult.set(instId, myMult);
            }

            // buff_log_original clamps judgment SAN damage to 0
            if (activeCardBuffs.some((b) => b.effect_id === "buff_log_original")) {
                judgmentDamage.decrypted_plus_count = 0;
                judgmentDamage.decrypted_count = 0;
                judgmentDamage.received_count = 0;
                judgmentDamage.lost_count = 0;
            }

            // Note: buff_normal_log (trigger: "on_play_start") is evaluated by RogueGameplaySan on play start.
            // Build score_context
            let totalCardBase = 0;
            let totalMultDelta = 0;
            const cardContributions: RogueCardScoreContribution[] = selectedInstances.map((s) => {
                const id = s.instance.card_instance_id;
                const b = contribBase.get(id) ?? 0;
                const m = contribMult.get(id) ?? 0;
                totalCardBase += b;
                totalMultDelta = roundDecimal(totalMultDelta + m);
                return {
                    card_instance_id: id,
                    base_score: fmtDecimal(b, 0),
                    multiplier_delta: fmtDecimal(m, 1),
                    suppression: suppressionState.get(id) ?? null,
                };
            });
            const cardMultiplier = Math.max(0, roundDecimal(1 + totalMultDelta));

            // Move played cards from in_play -> destination (discard / exhaust / draw)
            for (const sel of selectedInstances) {
                const instId = sel.instance.card_instance_id;
                const dest = destinationOverride.get(instId) ?? sel.config.default_destination;
                sel.instance.zone = dest;
                delete sel.instance.position;
                cardChanges.push({
                    operation: dest === "exhaust" ? "destroy_recycle" : "recycle",
                    target_card_instance_ids: [instId],
                    from_zone: "in_play",
                    to_zone: dest,
                });
            }

            // Keep remaining hand cards with their existing positions (matches live trace)
            const remainingHand = getOrderedHand(deck);
            const settledAt = nowSec();
            const attemptId = newHexId();

            const scoreContext: RogueScoreContext = {
                chart_base_score: active.node.chart_base_score,
                card_base_score: fmtDecimal(totalCardBase, 0),
                additional_score: "0",
                card_multiplier: fmtDecimal(cardMultiplier, 1),
                card_contributions: cardContributions,
                combined_multiplier: null,
                known_subtotal: null,
            };

            const cardSettlement: RogueCardSettlement = {
                timing_window_deltas: timingDeltas,
                node_id: active.node.node_id,
                settled_at: settledAt,
                hand_before_cards: handBefore,
                played_cards: playedCards,
                settlement_card_instance_ids: settlementOrdered.map((s) => s.instance.card_instance_id),
                suppression_results: suppressionResults,
                icon_ids: iconIds,
                node_buffs: [...active.node.node_buffs],
                card_buffs: activeCardBuffs,
                score_context: scoreContext,
                card_changes: cardChanges,
                san_before: sanBefore,
                san_after: currentSan,
                san_changes: sanChanges,
                pending_conditions: pendingConditions,
            };

            const hasUnlimitedProtection = protectionEffects.some(
                (p) => p.params.trigger_limit_per_attempt === null,
            );
            const playStartSnapshot: RoguePlayStartSnapshot = {
                timing_window_deltas: timingDeltas,
                icon_ids: iconIds,
                node_id: active.node.node_id,
                san: currentSan,
                max_san: run.maxSan,
                card_buffs: activeCardBuffs,
                hand: remainingHand,
                played_cards: playedCards,
                protection_effects: protectionEffects,
                protection_trigger_limit: hasUnlimitedProtection ? null : protectionEffects.length,
                global_buffs: run.globalBuffs || [],
                node_buffs: [...active.node.node_buffs],
                judgment_damage: judgmentDamage,
            };

            const attempt: RogueAttempt = {
                attempt_id: attemptId,
                node_id: active.node.node_id,
                attempt_no: 1,
                status: "started",
                previous_attempt_id: null,
                start_san: currentSan,
                start_max_san: run.maxSan,
                started_at: settledAt,
            };

            active.node.icon_ids = [...iconIds];
            active.node_progress = {
                node_id: active.node.node_id,
                phase: "playing",
                outcome: null,
            };
            active.card_settlement = cardSettlement;
            active.play_start_snapshot = playStartSnapshot;
            active.current_attempt = attempt;
            active._pendingFinishEffects = pendingFinishEffects;
            active._cardBaseScoreNum = totalCardBase;
            active._cardMultiplierNum = cardMultiplier;

            run.san = currentSan;
            run.activeNode = active;
            run.markModified("deck");
            run.markModified("activeNode");
            await run.save();

            return {
                status: "OK",
                ...buildRunView(run),
            };
        },

        async retryNode(
            user: UserDoc,
            body: { play_id?: unknown; node_id?: unknown; attempt_id?: unknown } | undefined,
        ) {
            if (!body || typeof body.node_id !== "string" || typeof body.attempt_id !== "string") {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const run = await findUserRunOrThrow(user, body.play_id);
            const active = run.activeNode as RogueNodeView | null;
            if (
                run.runStatus !== "active" ||
                !active ||
                active.node.node_id !== body.node_id ||
                active.node_progress.phase !== "playing" ||
                !active.current_attempt
            ) {
                throw new RogueApiError(409, "STATE_CONFLICT");
            }
            if (active.current_attempt.attempt_id !== body.attempt_id) {
                throw new RogueApiError(409, "ATTEMPT_NOT_CURRENT");
            }

            const snap = active.play_start_snapshot!;
            const nextAttempt: RogueAttempt = {
                attempt_id: newHexId(),
                node_id: active.node.node_id,
                attempt_no: active.current_attempt.attempt_no + 1,
                status: "started",
                previous_attempt_id: active.current_attempt.attempt_id,
                start_san: snap.san,
                start_max_san: snap.max_san,
                started_at: nowSec(),
            };

            active.current_attempt = nextAttempt;
            run.san = snap.san;
            run.activeNode = active;
            run.markModified("activeNode");
            await run.save();

            return {
                status: "OK",
                ...buildRunView(run),
            };
        },

        async finishNode(
            user: UserDoc,
            body:
                | {
                      play_id?: unknown;
                      node_id?: unknown;
                      attempt_id?: unknown;
                      completed?: unknown;
                      end_reason?: unknown;
                      san_after_play?: unknown;
                      performance?: unknown;
                      client_version?: unknown;
                      protection_usage?: unknown;
                  }
                | undefined,
        ) {
            if (
                !body ||
                typeof body.node_id !== "string" ||
                typeof body.attempt_id !== "string" ||
                typeof body.completed !== "boolean" ||
                typeof body.end_reason !== "string" ||
                typeof body.san_after_play !== "number" ||
                !Number.isFinite(body.san_after_play) ||
                !body.performance ||
                typeof body.performance !== "object"
            ) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const perf = body.performance as Partial<RoguePerformance>;
            const perfFields: (keyof RoguePerformance)[] = [
                "score",
                "grade",
                "combo",
                "max_combo",
                "decrypted_plus_count",
                "decrypted_count",
                "received_count",
                "lost_count",
            ];
            for (const f of perfFields) {
                const v = perf[f];
                if (typeof v !== "number" || !Number.isInteger(v) || v < 0) {
                    throw new RogueApiError(400, "INVALID_ARGUMENT");
                }
            }
            const performance = perf as RoguePerformance;
            const totalNotes =
                performance.decrypted_plus_count +
                performance.decrypted_count +
                performance.received_count +
                performance.lost_count;

            if (performance.combo > performance.max_combo || performance.score > 1010000) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const run = await findUserRunOrThrow(user, body.play_id);
            const active = run.activeNode as RogueNodeView | null;
            if (
                run.runStatus !== "active" ||
                !active ||
                active.node.node_id !== body.node_id ||
                active.node_progress.phase !== "playing" ||
                !active.current_attempt ||
                !active.play_start_snapshot ||
                !active.card_settlement
            ) {
                throw new RogueApiError(409, "STATE_CONFLICT");
            }
            if (active.current_attempt.attempt_id !== body.attempt_id) {
                throw new RogueApiError(409, "ATTEMPT_NOT_CURRENT");
            }

            const snap = active.play_start_snapshot;
            const sanAfterPlay = Math.round(body.san_after_play);
            if (sanAfterPlay < 0 || sanAfterPlay > run.maxSan) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            // Validate SAN consistency when no dynamic combo/protection modifiers are present
            const hasSpecialSanRules =
                snap.protection_effects.length > 0 ||
                snap.card_buffs.some(
                    (b) =>
                        b.effect_id === "buff_log_original" ||
                        b.effect_id === "buff_suddendeath" ||
                        b.effect_id === "buff_corian_sweet" ||
                        b.effect_id === "buff_normal_log" ||
                        b.effect_id === "buff_repeat",
                );
            if (!hasSpecialSanRules && body.completed) {
                const expectedDamage =
                    performance.decrypted_plus_count * snap.judgment_damage.decrypted_plus_count +
                    performance.decrypted_count * snap.judgment_damage.decrypted_count +
                    performance.received_count * snap.judgment_damage.received_count +
                    performance.lost_count * snap.judgment_damage.lost_count;
                const expectedSan = Math.max(0, snap.san - expectedDamage);
                if (Math.abs(sanAfterPlay - expectedSan) > 10000) {
                    throw new RogueApiError(400, "INVALID_RESULT");
                }
            }

            // Validate score consistency when completed with notes
            if (body.completed && totalNotes > 0) {
                const expectedScore = Math.floor(
                    (performance.decrypted_plus_count * 1010000 +
                        performance.decrypted_count * 1000000 +
                        performance.received_count * 500000) /
                        totalNotes,
                );
                if (Math.abs(performance.score - expectedScore) > 100) {
                    throw new RogueApiError(400, "INVALID_RESULT");
                }
            }

            const settledAt = nowSec();
            active.current_attempt.status = "accepted";

            // Failed / SAN depleted -> end run immediately with full NodeResult for client IsAccepted check
            if (!body.completed || body.end_reason === "san_depleted" || sanAfterPlay <= 0) {
                const failedNodeResult: RogueNodeResult = {
                    node_id: active.node.node_id,
                    accepted_attempt_id: active.current_attempt.attempt_id,
                    node_score: 0,
                    total_score_after: run.totalScore,
                    score_breakdown: null,
                    san_before_cards: active.card_settlement.san_before,
                    san_after_cards: active.card_settlement.san_after,
                    san_after_play: sanAfterPlay,
                    server_post_play_san_delta: 0,
                    san_after_settlement: sanAfterPlay,
                    settled_at: settledAt,
                    performance,
                    protection_usage: Array.isArray(body.protection_usage) ? body.protection_usage : [],
                    conditions: { fc: false, ad: false },
                    card_changes: [],
                    san_changes: [],
                };
                active.node_result = failedNodeResult;
                active.node_progress = {
                    node_id: active.node.node_id,
                    phase: "closed",
                    outcome: "failed",
                };
                const archived = sanitizeNodeView(active);
                run.nodes = [...((run.nodes || []) as RogueNodeView[]), archived];
                run.lastClosedNodeId = active.node.node_id;
                run.lastNodeResult = {
                    node_id: active.node.node_id,
                    outcome: "failed",
                    result: failedNodeResult,
                    reward: null,
                };
                run.san = sanAfterPlay;
                run.markModified("nodes");
                run.markModified("lastNodeResult");

                await finalizeRun(user, run, "failed", body.end_reason || "san_depleted");
                return {
                    status: "OK",
                    ...buildRunView(run),
                };
            }

            // Completed node: evaluate conditions & on_finish effects
            const fc = performance.lost_count === 0 && totalNotes > 0;
            const ad = fc && performance.received_count === 0;

            let postPlaySan = sanAfterPlay;
            const postSanChanges: RogueSanChange[] = [];
            const postCardChanges: RogueSettlementCardOp[] = [];
            let additionalScore = 0;
            let effectiveChartBaseScore = active.node.chart_base_score;
            let cardMult = active._cardMultiplierNum ?? Number(active.card_settlement.score_context.card_multiplier);
            const cardBaseScore = active._cardBaseScoreNum ?? Number(active.card_settlement.score_context.card_base_score);

            for (const item of active._pendingFinishEffects || []) {
                const eff = item.effect;
                const params = eff.params || {};
                switch (eff.effect_id) {
                    case "buff_fc_san_change": {
                        if (fc) {
                            const amount = Number(params.amount ?? 100000);
                            const before = postPlaySan;
                            const after = Math.min(run.maxSan, before + amount);
                            postPlaySan = after;
                            postSanChanges.push({
                                source_card_instance_id: item.card_instance_id,
                                source_effect_id: eff.effect_id,
                                before,
                                after,
                                delta: after - before,
                            });
                        }
                        break;
                    }
                    case "buff_ad_san_change": {
                        if (ad) {
                            const amount = Number(params.amount ?? 200000);
                            const before = postPlaySan;
                            const after = Math.min(run.maxSan, before + amount);
                            postPlaySan = after;
                            postSanChanges.push({
                                source_card_instance_id: item.card_instance_id,
                                source_effect_id: eff.effect_id,
                                before,
                                after,
                                delta: after - before,
                            });
                        }
                        break;
                    }
                    case "buff_yun_summer": {
                        const netLoss = snap.san - sanAfterPlay;
                        const threshold = Number(params.net_san_loss_threshold ?? 100000);
                        if (netLoss > threshold) {
                            const amount = Number(params.heal_amount ?? 200000);
                            const before = postPlaySan;
                            const after = Math.min(run.maxSan, before + amount);
                            postPlaySan = after;
                            postSanChanges.push({
                                source_card_instance_id: item.card_instance_id,
                                source_effect_id: eff.effect_id,
                                before,
                                after,
                                delta: after - before,
                            });
                        } else {
                            additionalScore += Number(params.otherwise_base_score ?? 2500);
                        }
                        break;
                    }
                    case "buff_lin_mech": {
                        additionalScore += performance.max_combo * Number(params.base_score_per_combo ?? 2);
                        break;
                    }
                    case "buff_corian_sweet": {
                        if (fc) {
                            additionalScore += Number(params.fc_base_score_bonus ?? 2000);
                            cardMult = roundDecimal(cardMult + Number(params.fc_score_multiplier_bonus ?? 0.2));
                        }
                        break;
                    }
                    case "buff_log_summer": {
                        if (ad) {
                            const factor = Number(params.ad_factor ?? 2);
                            additionalScore += Math.round(effectiveChartBaseScore * (factor - 1));
                        } else if (fc) {
                            const factor = Number(params.fc_factor ?? 1.5);
                            additionalScore += Math.round(effectiveChartBaseScore * (factor - 1));
                        }
                        break;
                    }
                    default:
                        break;
                }
            }

            const nodeBuffMap = getNodeBuffMap();
            const nodeMult =
                active.node.node_type === "boss" ? 2 : active.node.node_type === "hard" ? 1.5 : 1;
            let nodeBuffMult = 1;
            for (const bid of active.node.node_buffs) {
                const nb = nodeBuffMap.get(bid);
                if (nb) nodeBuffMult = roundDecimal(nodeBuffMult + nb.score_multiplier_delta);
            }
            const perfMult =
                performance.score >= 1009000 ? 1.6 : performance.score >= 1000000 ? 1.25 : 1;
            const combinedMultiplier = roundDecimal(nodeMult * nodeBuffMult * perfMult * cardMult);
            const rawFormulaValue = roundDecimal(
                (effectiveChartBaseScore + cardBaseScore + additionalScore) * combinedMultiplier,
                4,
            );
            const minimumApplied = rawFormulaValue <= 0;
            const nodeScore = Math.max(0, Math.floor(rawFormulaValue));
            const totalScoreAfter = run.totalScore + nodeScore;

            const scoreBreakdown: RogueScoreBreakdown = {
                chart_base_score: effectiveChartBaseScore,
                card_base_score: fmtDecimal(cardBaseScore, 0),
                additional_score: fmtDecimal(additionalScore, 0),
                card_multiplier: fmtDecimal(cardMult, 1),
                card_contributions: active.card_settlement.score_context.card_contributions,
                combined_multiplier: fmtDecimal(combinedMultiplier, 0),
                known_subtotal: null,
                multipliers: [
                    { source: "node", value: fmtDecimal(nodeMult, 0) },
                    { source: "node_buff", value: fmtDecimal(nodeBuffMult, 0) },
                    { source: "performance_score", value: fmtDecimal(perfMult, 0) },
                    { source: "cards", value: fmtDecimal(cardMult, 1) },
                ],
                formula_value: fmtDecimal(rawFormulaValue, 1),
                floored_score: String(nodeScore),
                minimum_applied: minimumApplied,
                node_score: nodeScore,
            };

            const nodeResult: RogueNodeResult = {
                node_id: active.node.node_id,
                accepted_attempt_id: active.current_attempt.attempt_id,
                node_score: nodeScore,
                total_score_after: totalScoreAfter,
                score_breakdown: scoreBreakdown,
                san_before_cards: active.card_settlement.san_before,
                san_after_cards: active.card_settlement.san_after,
                san_after_play: sanAfterPlay,
                server_post_play_san_delta: postPlaySan - sanAfterPlay,
                san_after_settlement: postPlaySan,
                settled_at: settledAt,
                performance,
                protection_usage: Array.isArray(body.protection_usage) ? body.protection_usage : [],
                conditions: { fc, ad },
                card_changes: postCardChanges,
                san_changes: postSanChanges,
            };

            run.totalScore = totalScoreAfter;
            run.completedNodeCount += 1;
            run.san = postPlaySan;
            active.node_result = nodeResult;

            // Award Rogue Story Mode prize song unlocks for hard/boss nodes (3, 6, 9)
            await grantStoryNodeSongPrize(user, run.mode, active.node.node_index);

            const nodeMap = (run.nodeMap || []) as RogueNodeMapEntry[];
            const isFinalNode = run.mode === "story" && active.node.node_index >= nodeMap.length;

            if (isFinalNode) {
                active.node_progress = {
                    node_id: active.node.node_id,
                    phase: "closed",
                    outcome: "success",
                };
                active.reward = null;
                const archived = sanitizeNodeView(active);
                run.nodes = [...((run.nodes || []) as RogueNodeView[]), archived];
                run.lastClosedNodeId = active.node.node_id;
                run.lastNodeResult = {
                    node_id: active.node.node_id,
                    outcome: "success",
                    result: nodeResult,
                    reward: null,
                };
                run.markModified("nodes");
                run.markModified("lastNodeResult");

                await finalizeRun(user, run, "cleared", "story_cleared");
                return {
                    status: "OK",
                    ...buildRunView(run),
                };
            }

            active.node_progress = {
                node_id: active.node.node_id,
                phase: "reward",
                outcome: "success",
            };
            active.reward = {
                node_id: active.node.node_id,
                offer_id: active.node.node_id,
                stage: "choice_pending",
                choice: null,
                rest_san_amount: DEFAULT_REST_SAN_AMOUNT,
                selected_card_id: null,
                granted_instance_id: null,
                san_before_choice: postPlaySan,
                san_after_choice: null,
                resolved_at: null,
            };

            run.activeNode = active;
            run.markModified("activeNode");
            await run.save();

            return {
                status: "OK",
                ...buildRunView(run),
            };
        },

        async chooseReward(
            user: UserDoc,
            body: { play_id?: unknown; node_id?: unknown; offer_id?: unknown; choice?: unknown } | undefined,
        ) {
            if (
                !body ||
                typeof body.node_id !== "string" ||
                typeof body.offer_id !== "string" ||
                (body.choice !== "card" && body.choice !== "rest")
            ) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const run = await findUserRunOrThrow(user, body.play_id);
            const active = run.activeNode as RogueNodeView | null;
            if (
                run.runStatus !== "active" ||
                !active ||
                active.node.node_id !== body.node_id ||
                active.node_progress.phase !== "reward" ||
                !active.reward ||
                active.reward.offer_id !== body.offer_id ||
                active.reward.stage !== "choice_pending"
            ) {
                throw new RogueApiError(409, "STATE_CONFLICT");
            }

            if (body.choice === "card") {
                active.reward.choice = "card";
                active.reward.stage = "card_pending";
                active.reward.candidate_card_ids = rollRewardCards(3);
                run.activeNode = active;
                run.markModified("activeNode");
                await run.save();

                return {
                    status: "OK",
                    ...buildRunView(run),
                };
            }

            // choice === "rest"
            const sanAfter = Math.min(run.maxSan, run.san + active.reward.rest_san_amount);
            run.san = sanAfter;
            active.reward.choice = "rest";
            active.reward.stage = "resolved";
            active.reward.san_after_choice = sanAfter;
            active.reward.resolved_at = nowSec();
            active.node_progress = {
                node_id: active.node.node_id,
                phase: "closed",
                outcome: "success",
            };

            const archived = sanitizeNodeView(active);
            run.nodes = [...((run.nodes || []) as RogueNodeView[]), archived];
            run.lastClosedNodeId = active.node.node_id;
            run.lastNodeResult = {
                node_id: active.node.node_id,
                outcome: "success",
                result: active.node_result,
                reward: active.reward,
            };
            run.currentNodeIndex += 1;
            run.currentNodeId = null;
            run.activeNode = null;
            run.markModified("nodes");
            run.markModified("lastNodeResult");
            run.markModified("activeNode");
            await run.save();

            return {
                status: "OK",
                ...buildRunView(run),
            };
        },

        async pickRewardCard(
            user: UserDoc,
            body: { play_id?: unknown; node_id?: unknown; offer_id?: unknown; card_id?: unknown } | undefined,
        ) {
            if (
                !body ||
                typeof body.node_id !== "string" ||
                typeof body.offer_id !== "string" ||
                typeof body.card_id !== "string"
            ) {
                throw new RogueApiError(400, "INVALID_ARGUMENT");
            }

            const run = await findUserRunOrThrow(user, body.play_id);
            const active = run.activeNode as RogueNodeView | null;
            if (
                run.runStatus !== "active" ||
                !active ||
                active.node.node_id !== body.node_id ||
                active.node_progress.phase !== "reward" ||
                !active.reward ||
                active.reward.offer_id !== body.offer_id ||
                active.reward.stage !== "card_pending"
            ) {
                throw new RogueApiError(409, "STATE_CONFLICT");
            }

            const candidates = active.reward.candidate_card_ids || [];
            if (!candidates.includes(body.card_id)) {
                throw new RogueApiError(400, "INVALID_REWARD");
            }

            const grantedInstanceId = newHexId();
            const deck = (run.deck || []) as RogueDeckCard[];
            deck.push({
                card_instance_id: grantedInstanceId,
                card_id: body.card_id,
                zone: "draw",
            });

            active.reward.selected_card_id = body.card_id;
            active.reward.granted_instance_id = grantedInstanceId;
            active.reward.san_after_choice = run.san;
            active.reward.stage = "resolved";
            active.reward.resolved_at = nowSec();
            active.node_progress = {
                node_id: active.node.node_id,
                phase: "closed",
                outcome: "success",
            };

            const archived = sanitizeNodeView(active);
            run.nodes = [...((run.nodes || []) as RogueNodeView[]), archived];
            run.lastClosedNodeId = active.node.node_id;
            run.lastNodeResult = {
                node_id: active.node.node_id,
                outcome: "success",
                result: active.node_result,
                reward: active.reward,
            };
            run.currentNodeIndex += 1;
            run.currentNodeId = null;
            run.activeNode = null;
            run.markModified("deck");
            run.markModified("nodes");
            run.markModified("lastNodeResult");
            run.markModified("activeNode");
            await run.save();

            return {
                status: "OK",
                ...buildRunView(run),
            };
        },

        async abandonPlay(user: UserDoc, body: { play_id?: unknown } | undefined) {
            const run = await findUserRunOrThrow(user, body?.play_id);
            if (run.runStatus !== "active") {
                return {
                    status: "OK",
                    ...buildRunView(run),
                };
            }

            const active = run.activeNode as RogueNodeView | null;
            if (active) {
                if (active.current_attempt && active.current_attempt.status === "started") {
                    active.current_attempt.status = "superseded";
                }
                const closedOutcome = active.node_progress.outcome ?? "abandoned";
                active.node_progress = {
                    node_id: active.node.node_id,
                    phase: "closed",
                    outcome: closedOutcome,
                };
                run.nodes = [...((run.nodes || []) as RogueNodeView[]), sanitizeNodeView(active)];
                run.lastClosedNodeId = active.node.node_id;
                run.lastNodeResult = {
                    node_id: active.node.node_id,
                    outcome: closedOutcome,
                    result: active.node_result ?? null,
                    reward: active.reward ?? null,
                };
                run.markModified("nodes");
                run.markModified("lastNodeResult");
            }

            await finalizeRun(user, run, "abandoned", "player_abandoned");
            return {
                status: "OK",
                ...buildRunView(run),
            };
        },
    };
}
