import { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { RogueApiError } from "../../../common/services/rogueService";

const rogueRoutes: FastifyPluginAsync = async (app) => {
    app.addHook("onSend", async (_request, reply, payload) => {
        reply.header("X-Rogue-Ruleset-Id", app.rogueService.getRulesetId());
        return payload;
    });

    const routeOptions = {
        preHandler: app.authService.verifyAuthToken,
        config: { encrypted: true },
    };

    const handle = <T>(
        fn: (request: FastifyRequest, reply: FastifyReply) => Promise<T> | T,
    ) => {
        return async (request: FastifyRequest, reply: FastifyReply) => {
            if (!request.user) {
                reply.status(401);
                return { status: "error", code: "USER_NOT_FOUND" };
            }
            try {
                return await fn(request, reply);
            } catch (err) {
                if (err instanceof RogueApiError) {
                    reply.status(err.httpStatus);
                    return {
                        status: "error",
                        code: err.code,
                        ...(err.issues ? { issues: err.issues } : {}),
                    };
                }
                throw err;
            }
        };
    };

    app.get(
        "/config",
        routeOptions,
        handle(() => app.rogueService.getConfigResponse()),
    );

    app.get(
        "/player_info",
        routeOptions,
        handle((request) => app.rogueService.getPlayerInfo(request.user!)),
    );

    app.get(
        "/get_selectable_skin",
        routeOptions,
        handle((request) => app.rogueService.getSelectableSkinsResponse(request.user!)),
    );

    app.get(
        "/shop",
        routeOptions,
        handle((request) => app.rogueService.getShopResponse(request.user!)),
    );

    app.post(
        "/shop/exchange",
        routeOptions,
        handle((request) =>
            app.rogueService.exchangeShopItem(
                request.user!,
                request.body as { product_id?: unknown; catalog_version?: unknown; request_id?: unknown } | undefined,
            ),
        ),
    );

    app.get(
        "/current_play",
        routeOptions,
        handle((request) => {
            const query = (request.query as { play_id?: string } | undefined) ?? {};
            return app.rogueService.getCurrentPlay(request.user!, query.play_id);
        }),
    );

    app.get(
        "/deck",
        routeOptions,
        handle((request) => {
            const query =
                (request.query as { play_id?: string; offset?: string; limit?: string; zone?: string } | undefined) ??
                {};
            return app.rogueService.getDeck(request.user!, query);
        }),
    );

    app.get(
        "/play_nodes",
        routeOptions,
        handle((request) => {
            const query =
                (request.query as { play_id?: string; offset?: string; limit?: string; node_id?: string } | undefined) ??
                {};
            return app.rogueService.getPlayNodes(request.user!, query);
        }),
    );

    app.get(
        "/play_result",
        routeOptions,
        handle((request) => {
            const query = (request.query as { play_id?: string } | undefined) ?? {};
            return app.rogueService.getPlayResult(request.user!, query);
        }),
    );

    app.post(
        "/start_play",
        routeOptions,
        handle((request) =>
            app.rogueService.startPlay(
                request.user!,
                request.body as { mode?: unknown; difficulty?: unknown; party?: unknown } | undefined,
            ),
        ),
    );

    app.post(
        "/enter_node",
        routeOptions,
        handle((request) =>
            app.rogueService.enterNode(
                request.user!,
                request.body as { play_id?: unknown; node_index?: unknown } | undefined,
            ),
        ),
    );

    app.post(
        "/settle_cards",
        routeOptions,
        handle((request) =>
            app.rogueService.settleCards(
                request.user!,
                request.body as { play_id?: unknown; node_id?: unknown; card_instance_ids?: unknown } | undefined,
            ),
        ),
    );

    app.post(
        "/retry_node",
        routeOptions,
        handle((request) =>
            app.rogueService.retryNode(
                request.user!,
                request.body as { play_id?: unknown; node_id?: unknown; attempt_id?: unknown } | undefined,
            ),
        ),
    );

    app.post(
        "/finish_node",
        routeOptions,
        handle((request) =>
            app.rogueService.finishNode(
                request.user!,
                request.body as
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
            ),
        ),
    );

    app.post(
        "/choose_reward",
        routeOptions,
        handle((request) =>
            app.rogueService.chooseReward(
                request.user!,
                request.body as
                    | { play_id?: unknown; node_id?: unknown; offer_id?: unknown; choice?: unknown }
                    | undefined,
            ),
        ),
    );

    app.post(
        "/pick_reward_card",
        routeOptions,
        handle((request) =>
            app.rogueService.pickRewardCard(
                request.user!,
                request.body as
                    | { play_id?: unknown; node_id?: unknown; offer_id?: unknown; card_id?: unknown }
                    | undefined,
            ),
        ),
    );

    app.post(
        "/abandon_play",
        routeOptions,
        handle((request) =>
            app.rogueService.abandonPlay(
                request.user!,
                request.body as { play_id?: unknown } | undefined,
            ),
        ),
    );
};

export default rogueRoutes;
