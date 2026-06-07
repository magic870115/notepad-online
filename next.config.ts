import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@tiptap/extension-collaboration",
    "@tiptap/extension-collaboration-caret",
    "@tiptap/y-tiptap",
    "yjs",
    "y-prosemirror"
  ]
};

export default nextConfig;
