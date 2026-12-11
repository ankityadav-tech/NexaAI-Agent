
import React, { useEffect, useState } from "react";

import {
    Check,
    Code2,
    Copy,
    Eye,
    PanelRightClose,
    PanelRightOpen,
    X
} from "lucide-react";

import { useSelector } from "react-redux";
import { easeInOut, motion } from "motion/react";
import Editor from "@monaco-editor/react";

function Artifact() {

    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    const [tab, setTab] = useState("code");
    const [activeFile, setActiveFile] = useState(0);
    const [copied, setCopied] = useState(false);

    const { artifacts } = useSelector(state => state.message);

    const files = artifacts?.[0]?.files || [];

    // Responsive screen detection
    useEffect(() => {

        const handleResize = () => {
            const mobile = window.innerWidth < 1024;

            setIsMobile(mobile);

            if (!mobile) {
                setMobileOpen(false);
            }
        };

        handleResize();

        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("resize", handleResize);
        };

    }, []);

    // Reset active file when files change
    useEffect(() => {

        if (activeFile >= files.length) {
            setActiveFile(0);
        }

    }, [files.length, activeFile]);

    // Reset copied status when changing files
    useEffect(() => {
        setCopied(false);
    }, [activeFile]);

    // Close drawer with Escape
    useEffect(() => {

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setMobileOpen(false);
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };

    }, []);

    // Conditional return after all hooks
    if (!artifacts || artifacts.length === 0) {
        return null;
    }

    const activeFileData = files[activeFile];
    const file = activeFileData?.content || "";

    const htmlFile = files.find(f =>
        f.name?.toLowerCase().endsWith(".html")
    );

    const cssFile = files.find(f =>
        f.name?.toLowerCase().endsWith(".css")
    );

    const jsFile = files.find(f =>
        f.name?.toLowerCase().endsWith(".js")
    );

    const canPreview = Boolean(htmlFile);

    // Preview document
    const previewDoc = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">

            <style>
                ${cssFile?.content || ""}
            </style>
        </head>

        <body>

            ${htmlFile?.content || ""}

            <script>
                ${jsFile?.content || ""}
            <\/script>

        </body>
        </html>
    `;

    // Copy code
    const handleCopy = async () => {

        try {

            await navigator.clipboard.writeText(file);

            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 2000);

        } catch (error) {

            console.error("Copy failed:", error);

        }

    };

    // Detect programming language
    const detectLanguage = (fileName = "") => {

        const name = fileName.toLowerCase();

        if (name.endsWith(".html")) return "html";
        if (name.endsWith(".css")) return "css";
        if (name.endsWith(".js")) return "javascript";
        if (name.endsWith(".jsx")) return "javascript";
        if (name.endsWith(".ts")) return "typescript";
        if (name.endsWith(".tsx")) return "typescript";
        if (name.endsWith(".json")) return "json";
        if (name.endsWith(".py")) return "python";
        if (name.endsWith(".cpp")) return "cpp";
        if (name.endsWith(".c")) return "c";

        return "plaintext";
    };

    const handleClose = () => {
        setMobileOpen(false);
    };

    return (

        <>

            {/* MOBILE OPEN BUTTON */}

            {isMobile && (

                <button
                    onClick={() => setMobileOpen(true)}
                    className="
                        fixed right-3 top-20 z-40
                        flex items-center justify-center gap-2
                        px-3 py-2.5
                        rounded-xl
                        bg-indigo-600
                        text-white
                        shadow-xl shadow-black/30
                        hover:bg-indigo-500
                        transition-all
                        border border-indigo-400/20
                    "
                    title="Open Artifact"
                >

                    <Code2 size={17} />

                    <span className="text-xs font-medium">
                        Code
                    </span>

                </button>

            )}


            {/* MOBILE BACKDROP */}

            {isMobile && mobileOpen && (

                <div
                    onClick={handleClose}
                    className="
                        fixed inset-0 z-40
                        bg-black/60
                        backdrop-blur-sm
                    "
                />

            )}


            {/* ARTIFACT PANEL */}

            <motion.div

                initial={false}

                animate={{
                    x: isMobile
                        ? (mobileOpen ? 0 : "100%")
                        : 0,

                    width: isMobile
                        ? "min(94vw, 500px)"
                        : collapsed
                            ? 48
                            : 400
                }}

                transition={{
                    duration: 0.3,
                    ease: easeInOut
                }}

                className={`
                    ${isMobile
                        ? "fixed inset-y-0 right-0 z-50"
                        : "relative h-full shrink-0"
                    }

                    border-l border-white/[0.08]
                    flex flex-col
                    overflow-hidden
                    bg-[#0d0f14]
                `}

            >

                {!collapsed || isMobile ? (

                    <div className="
                        flex flex-col
                        h-full
                        min-h-0
                        bg-[#0d0f14]
                    ">

                        {/* HEADER */}

                        <div className="
                            min-h-14
                            px-3 sm:px-4
                            border-b border-white/[0.06]
                            flex items-center
                            gap-2 sm:gap-3
                            shrink-0
                        ">

                            {/* DESKTOP COLLAPSE */}

                            {!isMobile && (

                                <button
                                    className="
                                        flex items-center justify-center
                                        w-8 h-8
                                        rounded-lg
                                        text-slate-500
                                        hover:text-slate-200
                                        hover:bg-white/[0.05]
                                        transition-colors
                                        shrink-0
                                    "
                                    onClick={() => setCollapsed(true)}
                                    title="Collapse panel"
                                >

                                    <PanelRightClose size={17} />

                                </button>

                            )}


                            {/* MOBILE CLOSE */}

                            {isMobile && (

                                <button
                                    className="
                                        flex items-center justify-center
                                        w-8 h-8
                                        rounded-lg
                                        text-slate-400
                                        hover:text-white
                                        hover:bg-white/[0.05]
                                        shrink-0
                                    "
                                    onClick={handleClose}
                                    title="Close panel"
                                >

                                    <X size={18} />

                                </button>

                            )}


                            {/* TITLE */}

                            <div className="
                                flex items-center gap-2
                                flex-1 min-w-0
                            ">

                                <div className="
                                    flex items-center justify-center
                                    w-7 h-7
                                    rounded-lg
                                    bg-indigo-500/10
                                    border border-indigo-500/20
                                    shrink-0
                                ">

                                    <Code2
                                        className="text-indigo-400"
                                        size={15}
                                    />

                                </div>

                                <div className="
                                    text-[13px]
                                    font-medium
                                    text-slate-200
                                    truncate
                                ">

                                    {artifacts?.[0]?.title || "Artifact"}

                                </div>

                            </div>


                            {/* COPY BUTTON */}

                            <button
                                onClick={handleCopy}
                                disabled={!activeFileData}
                                title="Copy code"
                                className="
                                    flex items-center justify-center
                                    w-8 h-8
                                    rounded-lg
                                    text-slate-400
                                    hover:text-white
                                    hover:bg-white/[0.05]
                                    disabled:opacity-30
                                    transition-colors
                                    shrink-0
                                "
                            >

                                {copied
                                    ? <Check
                                        size={16}
                                        className="text-green-400"
                                    />
                                    : <Copy size={16} />
                                }

                            </button>

                        </div>


                        {/* CODE / PREVIEW TABS */}

                        <div className="
                            flex items-center justify-between
                            gap-2
                            px-3 sm:px-4
                            py-2.5
                            border-b border-white/[0.06]
                            shrink-0
                        ">

                            <div className="
                                flex items-center gap-1
                                bg-white/[0.04]
                                border border-white/[0.06]
                                p-1 rounded-lg
                            ">

                                <button
                                    onClick={() => setTab("code")}
                                    className={`
                                        flex items-center gap-1.5
                                        px-3 py-1.5
                                        text-[11px]
                                        font-medium
                                        rounded-md
                                        transition-colors

                                        ${tab === "code"
                                            ? "bg-indigo-500 text-white"
                                            : "text-slate-500 hover:text-slate-200"
                                        }
                                    `}
                                >

                                    <Code2 size={13} />

                                    Code

                                </button>


                                <button
                                    onClick={() => setTab("preview")}
                                    className={`
                                        flex items-center gap-1.5
                                        px-3 py-1.5
                                        text-[11px]
                                        font-medium
                                        rounded-md
                                        transition-colors

                                        ${tab === "preview"
                                            ? "bg-indigo-500 text-white"
                                            : "text-slate-500 hover:text-slate-200"
                                        }
                                    `}
                                >

                                    <Eye size={13} />

                                    Preview

                                </button>

                            </div>


                            <span className="
                                text-[10px]
                                text-slate-600
                                shrink-0
                            ">

                                {files.length} {files.length === 1 ? "File" : "Files"}

                            </span>

                        </div>


                        {/* FILE TABS */}

                        {tab === "code" && (

                            <div className="
                                flex
                                min-h-10
                                border-b border-white/[0.06]
                                overflow-x-auto
                                shrink-0
                                [scrollbar-width:none]
                                [&::-webkit-scrollbar]:hidden
                            ">

                                {files.map((f, index) => (

                                    <button
                                        key={`${f.name}-${index}`}
                                        onClick={() => setActiveFile(index)}
                                        className={`
                                            px-3 sm:px-4
                                            py-2.5
                                            text-[11px]
                                            font-medium
                                            whitespace-nowrap
                                            border-r border-white/[0.05]
                                            relative
                                            transition-colors
                                            shrink-0

                                            ${activeFile === index
                                                ? "text-indigo-400"
                                                : "text-slate-500 hover:text-slate-300"
                                            }
                                        `}
                                    >

                                        {f?.name}

                                        {activeFile === index && (

                                            <div className="
                                                absolute bottom-0
                                                left-0 right-0
                                                h-[2px]
                                                bg-indigo-500
                                                rounded-t-full
                                            " />

                                        )}

                                    </button>

                                ))}

                            </div>

                        )}


                        {/* EDITOR / PREVIEW CONTENT */}

                        <div className="
                            flex-1
                            overflow-hidden
                            min-h-0
                            relative
                        ">

                            {tab === "code" ? (

                                files.length > 0 ? (

                                    <div className="
                                        w-full h-full
                                        overflow-hidden
                                    ">

                                        <Editor
                                            key={activeFileData?.name}
                                            theme="vs-dark"
                                            language={detectLanguage(activeFileData?.name)}
                                            value={file}
                                            height="100%"
                                            width="100%"
                                            options={{

                                                readOnly: true,

                                                minimap: {
                                                    enabled: false
                                                },

                                                fontSize: 13,

                                                wordWrap: "on",

                                                automaticLayout: true,

                                                scrollBeyondLastLine: false,

                                                padding: {
                                                    top: 16
                                                },

                                                lineNumbers: "on",

                                                renderLineHighlight: "none",

                                                tabSize: 2,

                                                scrollbar: {
                                                    verticalScrollbarSize: 6,
                                                    horizontalScrollbarSize: 6,
                                                    alwaysConsumeMouseWheel: false
                                                }

                                            }}
                                        />

                                    </div>

                                ) : (

                                    <div className="
                                        flex items-center justify-center
                                        h-full
                                        text-slate-500 text-xs
                                    ">

                                        No files available.

                                    </div>

                                )

                            ) : (

                                canPreview ? (

                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.3 }}
                                        className="
                                            w-full h-full
                                            bg-white
                                        "
                                    >

                                        <iframe
                                            title="Artifact Preview"
                                            srcDoc={previewDoc}
                                            sandbox="allow-scripts"
                                            className="
                                                w-full h-full
                                                bg-white
                                                border-none
                                            "
                                        />

                                    </motion.div>

                                ) : (

                                    <div className="
                                        flex flex-col
                                        items-center
                                        justify-center
                                        gap-3
                                        h-full
                                        text-slate-500
                                        text-xs
                                    ">

                                        <Eye
                                            size={25}
                                            className="opacity-40"
                                        />

                                        Preview requires an HTML file.

                                    </div>

                                )

                            )}

                        </div>


                        {/* FOOTER */}

                        <div className="
                            h-8
                            px-3 sm:px-4
                            border-t border-white/[0.06]
                            flex items-center
                            justify-between
                            shrink-0
                        ">

                            <span className="
                                text-[10px]
                                text-slate-600
                                truncate
                            ">

                                {tab === "code"
                                    ? activeFileData?.name || "No file selected"
                                    : "Live Preview"
                                }

                            </span>

                            <span className="
                                text-[10px]
                                text-slate-600
                                shrink-0
                            ">

                                NexaAI Editor

                            </span>

                        </div>

                    </div>

                ) : (

                    /* COLLAPSED DESKTOP SIDEBAR */

                    <div className="
                        hidden lg:flex
                        h-full
                        bg-[#0d0f14]
                        flex-col
                        items-center
                        py-4 gap-4
                    ">

                        <button
                            className="
                                flex items-center justify-center
                                w-8 h-8
                                rounded-lg
                                text-slate-500
                                hover:text-slate-200
                                hover:bg-white/[0.05]
                                transition-colors
                            "
                            onClick={() => setCollapsed(false)}
                            title="Expand panel"
                        >

                            <PanelRightOpen size={17} />

                        </button>


                        <div
                            className="
                                text-[10px]
                                font-medium
                                text-slate-600
                                tracking-widest
                                uppercase
                                whitespace-nowrap
                            "
                            style={{
                                writingMode: "vertical-lr",
                                transform: "rotate(180deg)"
                            }}
                        >

                            {artifacts?.[0]?.title || "Artifact"}

                        </div>

                    </div>

                )}

            </motion.div>

        </>

    );

}

export default Artifact;
