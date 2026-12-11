import proxy from "express-http-proxy";

export const proxyWithHeader = (serviceUrl) => {
    if (!serviceUrl) {
        throw new Error("Service URL is missing in gateway .env");
    }

    return proxy(serviceUrl, {
        proxyReqPathResolver: (req) => req.url,

        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            if (srcReq.user?.userId) {
                proxyReqOpts.headers["x-user-id"] = srcReq.user.userId;
            }

            return proxyReqOpts;
        },

        // Preserve streaming response
        userResDecorator: (proxyRes, proxyResData) => {
            return proxyResData;
        }
    });
};