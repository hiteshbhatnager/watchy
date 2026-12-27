import zlib from "node:zlib";

const COMPRESSIBLE_TYPES = /^(text\/|application\/(json|javascript|xml|svg\+xml))/i;

export function brotliCompression(req, res, next) {
    const acceptEncoding = String(req.headers["accept-encoding"] || "");
    const useBrotli = acceptEncoding.includes("br");
    const useGzip = !useBrotli && acceptEncoding.includes("gzip");

    if (!useBrotli && !useGzip) {
        return next();
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
        const payload = Buffer.from(JSON.stringify(body), "utf8");
        if (payload.length < 512) {
            return originalJson(body);
        }

        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Vary", "Accept-Encoding");

        if (useBrotli) {
            res.setHeader("Content-Encoding", "br");
            const compressed = zlib.brotliCompressSync(payload, {
                params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
            });
            res.removeHeader("Content-Length");
            return res.send(compressed);
        }

        res.setHeader("Content-Encoding", "gzip");
        const compressed = zlib.gzipSync(payload);
        res.removeHeader("Content-Length");
        return res.send(compressed);
    };

    const originalSend = res.send.bind(res);
    res.send = (body) => {
        if (res.getHeader("Content-Encoding")) {
            return originalSend(body);
        }

        const contentType = String(res.getHeader("Content-Type") || "");
        if (
            typeof body === "string" &&
            Buffer.byteLength(body) >= 512 &&
            (!contentType || COMPRESSIBLE_TYPES.test(contentType))
        ) {
            const payload = Buffer.from(body, "utf8");
            res.setHeader("Vary", "Accept-Encoding");
            if (useBrotli) {
                res.setHeader("Content-Encoding", "br");
                return originalSend(
                    zlib.brotliCompressSync(payload, {
                        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
                    })
                );
            }
            if (useGzip) {
                res.setHeader("Content-Encoding", "gzip");
                return originalSend(zlib.gzipSync(payload));
            }
        }

        return originalSend(body);
    };

    next();
}
