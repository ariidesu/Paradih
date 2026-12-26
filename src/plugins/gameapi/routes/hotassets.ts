import { FastifyPluginAsync } from "fastify";

interface PlatformParams {
    platform?: string;
}

interface AssetParams extends PlatformParams {
    "*": string;
}

const serverRoutes: FastifyPluginAsync = async (app) => {
    // NOTE: These three doesn't exist in the actual server lol
    app.get(
        "/download_catalog/:platform",
        async (request, reply) => {
            const platform = (request.params as PlatformParams).platform?.toLowerCase();
            if (platform !== "ios" && platform !== "android") {
                reply.status(400);
                return { status: "failed", code: "INVALID_PLATFORM" };
            }
            return app.gameDataService.getCatalog(platform).data;
        }
    );

    app.get(
        "/download_catalog_checksum/:platform",
        async (request, reply) => {
            const platform = (request.params as PlatformParams).platform?.toLowerCase();
            if (platform !== "ios" && platform !== "android") {
                reply.status(400);
                return { status: "failed", code: "INVALID_PLATFORM" };
            }
            return app.gameDataService.getCatalog(platform).checksum;
        }
    );

    app.get(
        "/download_asset/:platform/*",
        async (request, reply) => {
            const params = request.params as AssetParams;
            const platform = params.platform?.toLowerCase();
            if (platform !== "ios" && platform !== "android") {
                reply.status(400);
                return { status: "failed", code: "INVALID_PLATFORM" };
            }
            const assetPath = params["*"];
            if (!app.gameDataService.assetExists(platform, assetPath)) {
                reply.status(404);
                return "";
            }

            return reply.send(app.gameDataService.createAssetBinaryStreaming(request, reply, platform, assetPath));
        }
    )

    app.get(
        "/catalog",
        { preHandler: app.authService.verifyAuthToken, config: { encrypted: true } },
        async (request, reply) => {
            if (!request.user) {
                return { status: "failed", code: "USER_NOT_FOUND" };
            }
            
            const platform = (request.headers["x-platform"] as string)?.toLowerCase();
            if (platform !== "ios" && platform !== "android") {
                reply.status(400);
                return { status: "failed", code: "INVALID_PLATFORM" };
            }
            
            return {
                status: "OK",
                url: {
                    catalog: `${request.protocol}://${request.host}/server/hotassets/download_catalog/${platform}`,
                    checksum: `${request.protocol}://${request.host}/server/hotassets/download_catalog_checksum/${platform}`
                },
                version: app.gameDataService.getCatalogMetadata().version
            };
        }
    );

    app.post(
        "/sign",
        { preHandler: app.authService.verifyAuthToken, config: { encrypted: true } },
        async (request, reply) => {
            if (!request.user) {
                return { status: "failed", code: "USER_NOT_FOUND" };
            }

            const platform = (request.headers["x-platform"] as string)?.toLowerCase();
            if (platform !== "ios" && platform !== "android") {
                reply.status(400);
                return { status: "failed", code: "INVALID_PLATFORM" };
            }
            
            const { url_list } = request.body as { url_list: string[] };

            const data: {[key: string]: string} = {};
            url_list.forEach((url) => {
                data[url] = `${request.protocol}://${request.host}/server/hotassets/download_asset/${platform}${url}`;
            });
            return { status: "OK", data };
        }
    );

    app.get(
        "/translation",
        { preHandler: app.authService.verifyAuthToken, config: { encrypted: true } },
        async (request, reply) => {
            return {"status": "OK", "data": app.gameDataService.getTranslations() };
        }
    );

    app.get(
        "/songmeta",
        { preHandler: app.authService.verifyAuthToken, config: { encrypted: true } },
        async (request, reply) => {
            return {"status": "OK", "data": app.gameDataService.getSongMeta() };
        }
    );

    app.get(
        "/search_meta",
        { preHandler: app.authService.verifyAuthToken, config: { encrypted: true } },
        async () => {
            return { status: "ok", data: app.gameDataService.getSearchMeta() };
        }
    );
};

export default serverRoutes;
