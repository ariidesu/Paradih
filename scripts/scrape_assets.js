const fs = require("fs");
const zlib = require("zlib");
const { pipeline } = require("stream");
const { promisify } = require("util");
const multiprogress = require("./utils/multi-progress");
const { request } = require("./utils/paradigm");

const PLATFORMS = {
    ios: "iOS",
    android: "Android",
};

const streamPipeline = promisify(pipeline);

async function download(url, outPath) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Download failed: " + response.statusText);
    }
    const dir = outPath.split("/").slice(0, -1).join("/");
    if (dir && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    await streamPipeline(response.body, fs.createWriteStream(outPath));
}

function mergeHotfixTitleTexts(translationData, outPath) {
    if (!translationData || typeof translationData !== "object" || !fs.existsSync(outPath)) {
        return;
    }
    const langs = new Set(["en", "zh", "tc", "jp"]);
    const titles = JSON.parse(fs.readFileSync(outPath, "utf-8"));
    let updated = 0;
    for (const [lang, entries] of Object.entries(translationData)) {
        if (!langs.has(lang) || !entries || typeof entries !== "object") continue;
        for (const [key, value] of Object.entries(entries)) {
            if (typeof value !== "string" || !value.trim()) continue;
            let tid = null;
            let field = null;
            if (key.startsWith("achv_title__")) {
                tid = key.slice("achv_title__".length);
                field = "text";
            } else if (key.startsWith("achv_title_way__")) {
                tid = key.slice("achv_title_way__".length);
                field = "way";
            }
            if (!tid || !field) continue;
            titles[tid] = titles[tid] || {};
            titles[tid][field] = titles[tid][field] || {};
            titles[tid][field][lang] = value.trim();
            updated++;
        }
    }
    if (updated > 0) {
        fs.writeFileSync(outPath, JSON.stringify(titles, null, 2) + "\n");
        console.log(`Merged ${updated} hotfix title translations into ${outPath}`);
    }
}

async function downloadEncryptedDataResponse(url, outPath) {
    const data = (await request(url)).data;
    const dir = outPath.split("/").slice(0, -1).join("/");
    if (dir && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(outPath, JSON.stringify(data, null, 4));
    return data;
}

async function requestHot() {
    for (const platformKey in PLATFORMS) {
        const platform = PLATFORMS[platformKey];

        const response = await request("/server/hotassets/catalog", {
            headers: { "X-Platform": platform },
        });
        if (!fs.existsSync("../data/catalog")) {
            fs.mkdirSync("../data/catalog", { recursive: true });
        }
        fs.writeFileSync("../data/catalog/metadata.json", JSON.stringify({
            version: response.version
        }, null, 4));

        console.log(`Downloading catalog.json (Platform: ${platform})...`);
        await download(
            response.url.catalog,
            `../data/catalog/${platformKey}/catalog.json`
        );
        console.log(
            `Downloading catalog_checksum.json (Platform: ${platform})...`
        );
        await download(
            response.url.checksum,
            `../data/catalog/${platformKey}/catalog_checksum.json`
        );
    }
    console.log(`Downloading translation.json...`);
    const translationData = await downloadEncryptedDataResponse(
        "/server/hotassets/translation",
        "../data/translation.json"
    );
    mergeHotfixTitleTexts(translationData, "../data/title_texts.json");
    console.log(`Downloading songmeta.json...`);
    await downloadEncryptedDataResponse(
        "/server/hotassets/songmeta",
        "../data/songmeta.json"
    );
    console.log(`Downloading search_meta.json...`);
    await downloadEncryptedDataResponse(
        "/server/hotassets/search_meta",
        "../data/search_meta.json"
    );
}

async function requestAssets() {
    const platformFiles = {};

    for (const platformKey in PLATFORMS) {
        const platform = PLATFORMS[platformKey];

        const catalog = JSON.parse(
            fs.readFileSync(
                `../data/catalog/${platformKey}/catalog.json`,
                "utf-8"
            )
        );
        const catalogChecksum = JSON.parse(
            fs.readFileSync(
                `../data/catalog/${platformKey}/catalog_checksum.json`,
                "utf-8"
            )
        );
        const assetPaths = [];
        catalog.m_InternalIds.forEach((id) => {
            if (id.includes("{PostDownloadSecureAddressables.RuntimePath}")) {
                assetPaths.push(
                    id.replace(
                        "{PostDownloadSecureAddressables.RuntimePath}",
                        ""
                    )
                );
            }
        });

        const requestPaths = [];
        for (const path of assetPaths) {
            // check if the asset exists and has the exact checksum
            const localPath = `../assets/${platformKey}${path}`;
            if (fs.existsSync(localPath)) {
                const filename = path.split("/").pop();
                const data = fs.readFileSync(localPath);
                const calculatedChecksum =
                    (zlib.crc32(data) & 0xffffffff) >>> 0;

                if (catalogChecksum[filename] == calculatedChecksum) {
                    continue;
                }
            }

            requestPaths.push(path);
        }

        if (requestPaths.length == 0) {
            console.log(`No assets to download for platform: ${platform}`);
            continue;
        }
        console.log(
            `Requesting for ${requestPaths.length} assets (Platform: ${platform})...`
        );
        const response = await request("/server/hotassets/sign", {
            method: "POST",
            body: { url_list: requestPaths },
            headers: { "X-Platform": platform },
        });

        platformFiles[platformKey] = response.data;
    }

    const bars = new multiprogress();

    await Promise.all(
        Object.keys(platformFiles).map(async (platformKey) => {
            const files = platformFiles[platformKey];
            const length = Object.keys(files).length;
            if (length == 0) return;

            const bar = bars.newBar("  :platform [:percent] ETA: :etas [:bar] :filename", {
                complete: "#",
                incomplete: " ",
                width: 30,
                total: length,
            });
            bar.update(0, { platform: PLATFORMS[platformKey], filename: "" });

            let cnt = 0;
            for (const fileKey in files) {
                const filename = fileKey.split("/").pop();

                bar.update(cnt / length, {
                    platform: PLATFORMS[platformKey],
                    filename,
                });
                const outPath = `../assets/${platformKey}${fileKey}`;
                const dir = outPath.split("/").slice(0, -1).join("/");
                if (!fs.existsSync(dir)) {
                    fs.mkdirSync(dir, { recursive: true });
                }
                await download(files[fileKey], outPath);
                cnt++;
                bar.update(cnt / length, {
                    platform: PLATFORMS[platformKey],
                    filename,
                });
            }
        })
    );
}

(async () => {
    await requestHot();
    await requestAssets();

    process.exit(0);
})();
