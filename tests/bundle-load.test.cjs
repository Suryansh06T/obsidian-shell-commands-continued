const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");

test("compiled main.js loads without top-level/circular import errors", () => {
    const bundlePath = path.join(__dirname, "..", "main.js");
    const code = fs.readFileSync(bundlePath, "utf8");
    const names = new Set([...code.matchAll(/import_obsidian\d*\.([A-Za-z0-9_$]+)/g)].map(m => m[1]));
    class DummyClass {}
    class Plugin extends DummyClass {
        constructor() { super(); this.app = {}; }
    }
    const obsidian = {__esModule: true, apiVersion: "1.16.0", Platform: {isDesktop: true, isDesktopApp: true, isMobile: false}};
    for (const name of names) {
        if (name === "Plugin") obsidian[name] = Plugin;
        else if (/^[A-Z]/.test(name)) obsidian[name] = class extends DummyClass {};
        else if (name === "getIconIds") obsidian[name] = () => [];
        else if (name === "normalizePath") obsidian[name] = (p) => p;
        else if (name === "parseYaml") obsidian[name] = () => ({});
        else if (name === "setIcon" || name === "sanitizeHTMLToDom") obsidian[name] = () => ({});
        else obsidian[name] = () => undefined;
    }
    const electron = {__esModule: true, shell: {openExternal() {}}, clipboard: {writeText() {}}};
    const originalLoad = Module._load;
    Module._load = function (request) {
        if (request === "obsidian") return obsidian;
        if (request === "electron") return electron;
        return originalLoad.apply(this, arguments);
    };
    try {
        const pluginModule = require(bundlePath);
        assert.equal(typeof pluginModule.default, "function");
        assert.equal(typeof pluginModule.default.prototype.onload, "function");
    } finally {
        Module._load = originalLoad;
    }
});
