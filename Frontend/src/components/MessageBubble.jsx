
import React, { useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
    Copy,
    Check,
    ExternalLink,
    X
} from 'lucide-react';

// Remove all individual token backgrounds.
// Preserve original syntax highlighting colors.
const cleanCodeTheme = Object.fromEntries(
    Object.entries(oneDark).map(([selector, styles]) => [
        selector,
        {
            ...styles,
            background: 'transparent',
            backgroundColor: 'transparent',
            boxShadow: 'none'
        }
    ])
);

function MessageBubble({ role, content, images = [] }) {

    const isUser = role === "user";

    const [lightBox, setLightBox] = useState(null);
    const [copied, setCopied] = useState(false);

    const handleCopy = async (text) => {
        try {
            await navigator.clipboard.writeText(text);

            setCopied(true);

            setTimeout(() => setCopied(false), 2000);

        } catch (error) {
            console.error("Copy failed:", error);
        }
    };

    const getImageUrl = (img) => {
        return typeof img === "string" ? img : img?.url;
    };

    const handleDownload = async (url, index) => {
        try {
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error("Image download failed");
            }

            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = blobUrl;
            link.download = `NexaAI-Image-${index + 1}.png`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

        } catch (error) {
            console.error("Download failed:", error);

            window.open(url, "_blank", "noopener,noreferrer");
        }
    };

    return (
        <div className={`flex w-full mb-6 ${isUser ? "justify-end" : "justify-start"}`}>

            <div
                className={`min-w-0 max-w-[95%] md:max-w-[85%]
                ${
                    isUser
                        ? "bg-linear-to-br from-indigo-500 to-violet-700 text-white rounded-3xl rounded-tr-sm px-5 py-3"
                        : "w-full text-[#ececec]"
                }`}
            >

                {/* Images */}
                {images?.length > 0 && (
                    <div className="flex flex-wrap gap-3 mb-4">

                        {images.map((img, i) => (
                            <div
                                key={i}
                                className="w-full max-w-2xl space-y-2"
                            >

                                <img
                                    src={getImageUrl(img)}
                                    alt={img.prompt || "Generated image"}
                                    loading="lazy"
                                    onClick={() => setLightBox(getImageUrl(img))}
                                    onError={(e) => e.currentTarget.remove()}
                                    className="w-full h-auto object-contain rounded-xl
                                    border border-white/10 cursor-zoom-in
                                    hover:opacity-90 transition"
                                />

                                <div className="flex gap-4 text-sm">

                                    <button
                                        onClick={() => handleDownload(getImageUrl(img), i)}
                                        className="text-blue-400 hover:text-blue-300"
                                    >
                                        Download Image
                                    </button>

                                    <a
                                        href={getImageUrl(img)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-400 hover:text-blue-300"
                                    >
                                        Open Image URL
                                    </a>

                                </div>

                            </div>
                        ))}

                    </div>
                )}

                {/* User Message */}
                {isUser ? (

                    <div className="whitespace-pre-wrap leading-7 text-[15px]">
                        {content}
                    </div>

                ) : (

                    /* AI Response */
                    <Markdown
                        remarkPlugins={[remarkGfm]}
                        components={{

                            h1: ({ children }) => (
                                <h1 className="text-2xl font-bold text-white mt-7 mb-4">
                                    {children}
                                </h1>
                            ),

                            h2: ({ children }) => (
                                <h2 className="text-xl font-semibold text-white mt-7 mb-3">
                                    {children}
                                </h2>
                            ),

                            h3: ({ children }) => (
                                <h3 className="text-lg font-semibold text-white mt-6 mb-3">
                                    {children}
                                </h3>
                            ),

                            h4: ({ children }) => (
                                <h4 className="text-base font-semibold text-white mt-5 mb-2">
                                    {children}
                                </h4>
                            ),

                            p: ({ children }) => (
                                <p className="text-[15px] leading-7 text-[#d1d5db] mb-4 last:mb-0">
                                    {children}
                                </p>
                            ),

                            strong: ({ children }) => (
                                <strong className="font-semibold text-white">
                                    {children}
                                </strong>
                            ),

                            em: ({ children }) => (
                                <em className="italic text-gray-300">
                                    {children}
                                </em>
                            ),

                            a: ({ href, children }) => (
                                <a
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-400 hover:text-blue-300 underline underline-offset-4 break-all"
                                >
                                    {children}
                                    <ExternalLink size={12} className="inline ml-1" />
                                </a>
                            ),

                            ul: ({ children }) => (
                                <ul className="list-disc pl-6 my-4 space-y-2 text-[#d1d5db] marker:text-gray-400">
                                    {children}
                                </ul>
                            ),

                            ol: ({ children }) => (
                                <ol className="list-decimal pl-6 my-4 space-y-2 text-[#d1d5db] marker:text-gray-400">
                                    {children}
                                </ol>
                            ),

                            li: ({ children }) => (
                                <li className="pl-1 leading-7">
                                    {children}
                                </li>
                            ),

                            blockquote: ({ children }) => (
                                <blockquote className="border-l-4 border-gray-500 pl-4 py-1 my-5 text-gray-300">
                                    {children}
                                </blockquote>
                            ),

                            code: ({ className, children, ...props }) => {

                                const isBlock = Boolean(
                                    className?.includes("language-")
                                );

                                if (isBlock) {
                                    return (
                                        <code
                                            className={className}
                                            {...props}
                                        >
                                            {children}
                                        </code>
                                    );
                                }

                                return (
                                    <code
                                        className="bg-[#2f2f2f] text-[#e5e7eb] px-1.5 py-0.5 rounded-md text-[13px] font-mono"
                                        {...props}
                                    >
                                        {children}
                                    </code>
                                );
                            },

                            pre: ({ children }) => {

                                const codeElement = React.Children
                                    .toArray(children)
                                    .find(child => React.isValidElement(child));

                                const code = codeElement?.props?.children || "";

                                const className = codeElement?.props?.className || "";

                                const languageMatch = className.match(
                                    /language-([\w-]+)|lang-([\w-]+)/
                                );

                                const language =
                                    languageMatch?.[1] ||
                                    languageMatch?.[2] ||
                                    "text";

                                const codeText = String(code).replace(/\n$/, "");

                                return (
                                    <div className="my-5 rounded-xl overflow-hidden border border-[#424242] bg-[#1e1e1e]">

                                        {/* Code Header */}
                                        <div className="flex justify-between items-center px-4 py-2.5 bg-[#2a2a2a] border-b border-[#424242]">

                                            <span className="text-xs text-gray-400 font-medium">
                                                {language}
                                            </span>

                                            <button
                                                onClick={() => handleCopy(codeText)}
                                                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition"
                                            >
                                                {copied ? (
                                                    <>
                                                        <Check size={14} />
                                                        Copied
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy size={14} />
                                                        Copy code
                                                    </>
                                                )}
                                            </button>

                                        </div>

                                        {/* Code Content */}
                                        <SyntaxHighlighter
                                            language={language}
                                            style={cleanCodeTheme}
                                            customStyle={{
                                                margin: 0,
                                                padding: '18px',
                                                background: '#1e1e1e',
                                                backgroundColor: '#1e1e1e',
                                                fontSize: '13px',
                                                lineHeight: '1.7',
                                                overflowX: 'auto',
                                                border: 'none',
                                                boxShadow: 'none'
                                            }}
                                            codeTagProps={{
                                                style: {
                                                    background: 'transparent',
                                                    backgroundColor: 'transparent',
                                                    boxShadow: 'none'
                                                }
                                            }}
                                            wrapLongLines={false}
                                        >
                                            {codeText}
                                        </SyntaxHighlighter>

                                    </div>
                                );
                            },

                            hr: () => (
                                <hr className="border-[#424242] my-6" />
                            ),

                            table: ({ children }) => (
                                <div className="overflow-x-auto my-5 rounded-lg border border-[#424242]">

                                    <table className="w-full text-sm text-left border-collapse">
                                        {children}
                                    </table>

                                </div>
                            ),

                            thead: ({ children }) => (
                                <thead className="bg-[#2a2a2a]">
                                    {children}
                                </thead>
                            ),

                            tbody: ({ children }) => (
                                <tbody>{children}</tbody>
                            ),

                            tr: ({ children }) => (
                                <tr className="border-b border-[#424242] last:border-0 hover:bg-[#ffffff08]">
                                    {children}
                                </tr>
                            ),

                            th: ({ children }) => (
                                <th className="px-4 py-3 font-semibold text-white whitespace-nowrap">
                                    {children}
                                </th>
                            ),

                            td: ({ children }) => (
                                <td className="px-4 py-3 text-[#d1d5db] min-w-[110px] align-top">
                                    {children}
                                </td>
                            ),

                            input: ({ checked }) => (
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    readOnly
                                    className="mr-2 accent-blue-500"
                                />
                            )

                        }}
                    >
                        {content || ""}
                    </Markdown>

                )}

            </div>

            {/* Image Lightbox */}
            {lightBox && (
                <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6">

                    <button
                        onClick={() => setLightBox(null)}
                        className="absolute top-5 right-5 text-white bg-white/10 rounded-full p-2"
                    >
                        <X />
                    </button>

                    <img
                        src={getImageUrl(lightBox)}
                        alt="Preview"
                        className="max-w-[90vw] max-h-[85vh] object-contain rounded-xl"
                    />

                </div>
            )}

        </div>
    );
}

export default MessageBubble;
