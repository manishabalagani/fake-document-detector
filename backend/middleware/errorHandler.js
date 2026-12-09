const multer = require("multer");

const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    // Upload errors from multer
    if (err instanceof multer.MulterError) {
        const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

        return res.status(status).json({
            success: false,
            message:
                err.code === "LIMIT_FILE_SIZE"
                    ? "The uploaded file is larger than the 10 MB limit."
                    : `Upload rejected: ${err.message}`
        });
    }

    // File type errors raised by the upload filter
    if (err && err.message === "Only PDF files are supported") {
        return res.status(415).json({
            success: false,
            message: err.message
        });
    }

    console.error("Unhandled error:", err);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
};

module.exports = {
    notFound,
    errorHandler
};
