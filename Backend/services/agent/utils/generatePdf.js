
import PDFDocument from "pdfkit";
import { marked } from "marked";

export const generatePdf = async (content) => {

    return new Promise((resolve, reject) => {

        try {

            const doc = new PDFDocument({
                size: "A4",
                margin: 50,
                bufferPages: true,
                info: {
                    Author: "NexaAI",
                    Title: "NexaAI Document",
                    Creator: "NexaAI"
                }
            });

            const chunks = [];

            doc.on("data", (chunk) => chunks.push(chunk));

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", reject);

            const tokens = marked.lexer(content);

            const renderTokens = (items) => {

                items.forEach((token) => {

                    switch (token.type) {

                        case "heading": {
                            const sizes = {
                                1: 26,
                                2: 20,
                                3: 16,
                                4: 13
                            };

                            doc.moveDown(0.8);
                            doc
                                .fillColor("#111827")
                                .font("Helvetica-Bold")
                                .fontSize(sizes[token.depth] || 13)
                                .text(token.text, {
                                    lineGap: 4
                                });

                            doc.moveDown(0.4);
                            break;
                        }

                        case "paragraph":
                            doc
                                .fillColor("#374151")
                                .font("Helvetica")
                                .fontSize(11)
                                .text(token.text, {
                                    lineGap: 5,
                                    paragraphGap: 8
                                });

                            doc.moveDown(0.4);
                            break;

                        case "list":
                            token.items.forEach((item, index) => {

                                const marker = token.ordered
                                    ? `${index + 1}. `
                                    : "• ";

                                doc
                                    .fillColor("#374151")
                                    .font("Helvetica")
                                    .fontSize(11)
                                    .text(marker + item.text, {
                                        indent: 15,
                                        lineGap: 4
                                    });

                            });

                            doc.moveDown(0.5);
                            break;

                        case "blockquote":
                            doc
                                .fillColor("#6B7280")
                                .font("Helvetica-Oblique")
                                .fontSize(11)
                                .text(token.text, {
                                    indent: 20,
                                    lineGap: 5
                                });

                            doc.moveDown();
                            break;

                        case "code":
                            doc
                                .fillColor("#111827")
                                .font("Courier")
                                .fontSize(9)
                                .text(token.text, {
                                    indent: 10,
                                    lineGap: 3
                                });

                            doc.moveDown();
                            break;

                        case "table":
                            doc
                                .font("Helvetica")
                                .fontSize(9)
                                .fillColor("#374151");

                            token.header.forEach(cell => {
                                doc.text(cell.text, {
                                    continued: true,
                                    width: 150
                                });
                            });

                            doc.moveDown(0.5);

                            token.rows.forEach(row => {
                                row.forEach(cell => {
                                    doc.text(cell.text, {
                                        continued: true,
                                        width: 150
                                    });
                                });

                                doc.moveDown(0.3);
                            });

                            doc.moveDown();
                            break;

                        case "hr":
                            doc.moveDown();
                            doc
                                .moveTo(50, doc.y)
                                .lineTo(545, doc.y)
                                .strokeColor("#D1D5DB")
                                .stroke();

                            doc.moveDown();
                            break;

                        case "space":
                            doc.moveDown();
                            break;

                        default:
                            if (token.tokens) {
                                renderTokens(token.tokens);
                            }
                    }

                });

            };

            // Document content
            renderTokens(tokens);

            // Footer
            doc.moveDown();

            doc
                .fillColor("#9CA3AF")
                .font("Helvetica")
                .fontSize(9)
                .text("Generated by NexaAI", {
                    align: "center"
                });

            doc.end();

        } catch (error) {
            reject(error);
        }

    });

};
