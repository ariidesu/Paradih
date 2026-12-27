import { FastifyInstance } from 'fastify';
import { UserDoc } from '../../common/models/User';

export function isPrdOnlineActive(app: FastifyInstance, user: { prdOnline?: boolean; prdOnlineTime?: number }): boolean {
    const now = Math.floor(Date.now() / 1000);
    return Boolean(
        app.config.PARADIGM_ONLINE_ENABLED &&
        (app.config.PARADIGM_ONLINE_FORCE_ACTIVE ||
            (user.prdOnline && (user.prdOnlineTime ?? -1) > now)),
    );
}

function extractActiveSkin(saveData: Map<string, any> | Record<string, any> | undefined | null): string {
    if (!saveData) return "para/default";
    const get = (k: string) => (saveData instanceof Map ? saveData.get(k) : saveData[k]);
    const activeCharacter = (get("/dict/currentCharacter") as string) || "para";
    return (get(`/dict/skin/active/${activeCharacter}`) as string) || "para/default";
}

export function playerCards(app: FastifyInstance) {
    function formatStyle(style: { title?: string; background?: string } | null | undefined) {
        if (!style) return style ?? null;
        return {
            title: style.title,
            titleText: app.gameDataService.getTitleText(style.title),
            background: style.background,
        };
    }

    async function getSaveInfo(userIds: UserDoc["_id"][]) {
        const saves = userIds.length ? await app.models.UserSave.find({ userId: { $in: userIds } }).lean() : [];
        const byUserId = new Map(
            saves.map((s) => [
                String(s.userId),
                { activeSkin: extractActiveSkin(s.data as any), level: app.gameDataService.getPlayerLevel(s.data as any) },
            ]),
        );
        return (userId: UserDoc["_id"]) => byUserId.get(String(userId)) ?? { activeSkin: "para/default", level: 0 };
    }

    return { formatStyle, getSaveInfo };
}
