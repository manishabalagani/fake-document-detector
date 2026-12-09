const { Document, Analysis } = require("../models");

const FILE_TYPE_LABELS = {
    "application/pdf": "PDF",
    "image/jpeg": "JPG",
    "image/png": "PNG"
};

const serializeDocument = (document) => {
    const data = document.toJSON();
    const analysis = data.Analysis || null;

    delete data.Analysis;

    return {
        ...data,
        fileTypeLabel: FILE_TYPE_LABELS[data.fileType] || "FILE",
        analysis: analysis
            ? {
                result: analysis.result,
                confidence: analysis.confidence,
                reason: analysis.reason,
                analyzedAt: analysis.analyzedAt
            }
            : null
    };
};

const uploadDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a document"
            });
        }

        const document = await Document.create({
            userId: req.user.id,
            originalName: req.file.originalname,
            fileName: req.file.filename,
            filePath: req.file.path,
            fileType: req.file.mimetype,
            status: "uploaded"
        });

        res.status(201).json({
            success: true,
            message: "Document uploaded successfully",
            document: serializeDocument(document)
        });

    } catch (error) {
        console.error("Document upload error:", error);

        res.status(500).json({
            success: false,
            message: "Document upload failed"
        });
    }
};

const getMyDocuments = async (req, res) => {
    try {
        const documents = await Document.findAll({
            where: {
                userId: req.user.id
            },
            include: [
                {
                    model: Analysis,
                    attributes: [
                        "result",
                        "confidence",
                        "reason",
                        "analyzedAt"
                    ]
                }
            ],
            order: [
                ["createdAt", "DESC"]
            ]
        });

        res.json({
            success: true,
            documents: documents.map(serializeDocument)
        });

    } catch (error) {
        console.error("Get documents error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch documents"
        });
    }
};

module.exports = {
    uploadDocument,
    getMyDocuments
};
