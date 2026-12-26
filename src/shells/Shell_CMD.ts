/*
 * 'Shell commands' plugin for Obsidian.
 * Copyright (C) 2021 - 2025 Jarkko Linnanvirta
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, version 3.0 of the License.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * Contact the author (Jarkko Linnanvirta): https://github.com/Taitava/
 */

import {PlatformId} from "../settings/SC_MainSettings";
import {normalizePath2} from "../Common";
import {BuiltinShell} from "./BuiltinShell";
import {SpawnAugmentation} from "./Shell";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {debugLog} from "../Debug";

export class Shell_CMD extends BuiltinShell {
    protected ownedShellBinaries = [
        "CMD.EXE",
    ];

    /**
     * cmd.exe /c only executes the first line of a multiline command (issue #306). For multiline commands, write a
     * temporary .cmd file and execute it instead. The temporary directory is removed when the process exits.
     */
    protected async augmentSpawn(spawnAugmentation: SpawnAugmentation): Promise<boolean> {
        const shellCommandContent = spawnAugmentation.shellCommandContent;
        if (!/[\r\n]/.test(shellCommandContent)) {
            return super.augmentSpawn(spawnAugmentation);
        }

        let tempDirectory: string | null = null;
        try {
            tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "obsidian-shellcommands-"));
            const batchFilePath = path.join(tempDirectory, "command.cmd");
            // @echo off preserves the non-echoing behaviour of cmd.exe /c, and CRLF is required for reliable batch parsing.
            const batchContent = "@echo off\r\n" + shellCommandContent.replace(/\r\n|\r|\n/g, "\r\n") + "\r\n";
            fs.writeFileSync(batchFilePath, batchContent, {encoding: "utf8"});

            // Execute the batch file directly with cmd.exe rather than going through Node's shell option, which only
            // passes the first line to cmd.exe /c.
            spawnAugmentation.spawnOptions.shell = false;
            spawnAugmentation.spawnOptions.windowsVerbatimArguments = true;
            spawnAugmentation.shellCommandContent = process.env.ComSpec || "CMD.EXE";
            spawnAugmentation.spawnArguments = [
                "/d",
                "/s",
                "/c",
                `"${batchFilePath}"`,
            ];
            const directoryToRemove = tempDirectory;
            spawnAugmentation.afterSpawn = (childProcess) => {
                const cleanup = () => {
                    try {
                        fs.rmSync(directoryToRemove, {recursive: true, force: true});
                    } catch (error) {
                        debugLog("Failed to remove temporary cmd.exe batch directory: " + error.message);
                    }
                };
                childProcess.once("exit", cleanup);
                childProcess.once("error", cleanup);
            };
            debugLog("Executing multiline cmd.exe command via temporary batch file: " + batchFilePath);
            return true;
        } catch (error) {
            if (tempDirectory) {
                try {
                    fs.rmSync(tempDirectory, {recursive: true, force: true});
                } catch {
                    // Ignore cleanup errors.
                }
            }
            this.plugin.newError("CMD.EXE: Failed to prepare a temporary batch file for a multiline command: " + error.message);
            return false;
        }
    }

    protected getEscaper(rawValue: string): null {
        // :'(
        return null;
    }

    public getName(): string {
        return "cmd.exe";
    }

    public getBinaryPath(): string {
        return "CMD.EXE";
    }

    public getSupportedHostPlatforms(): PlatformId[] {
        return [
            "win32",
        ];
    }

    public getPathSeparator(): ";" {
        return ";";
    }

    public translateAbsolutePath(originalPath: string): string {
        return normalizePath2(originalPath, true);
    }

    public translateRelativePath(originalPath: string): string {
        return normalizePath2(originalPath, true);
    }
}