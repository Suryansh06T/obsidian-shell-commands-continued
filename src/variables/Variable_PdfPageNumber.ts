/*
 * 'Shell commands' plugin for Obsidian.
 * Copyright (C) 2021 - 2025 Jarkko Linnanvirta
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, version 3.0.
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

import {Variable} from "./Variable";
import {Shell} from "../shells/Shell";

/**
 * Returns the current page number of the active PDF view in Obsidian (issue #464).
 */
export class Variable_PdfPageNumber extends Variable {
    public variable_name = "pdf_page_number";
    public help_text = "Returns the current page number of the active PDF file.";
    protected always_available = false;

    protected async generateValue(shell: Shell): Promise<string> {
        const activeFile = this.app.workspace.getActiveFile();
        if (!activeFile || activeFile.extension.toLowerCase() !== "pdf") {
            this.throw("No PDF file is active. Open a PDF file in the main pane first.");
        }

        // The PDF view's internal object hierarchy has changed between Obsidian versions, so try the known paths.
        // Obsidian's public API does not expose the current PDF page number.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const workspace = this.app.workspace as any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const activeView: any = workspace.activeLeaf?.view ?? workspace.getActiveFileView?.();
        if (!activeView) {
            this.throw("No active PDF view is available.");
        }

        const pageNumberCandidates: unknown[] = [
            activeView.pdfViewer?.pdfViewer?.currentPageNumber,
            activeView.pdfViewer?.currentPageNumber,
            activeView.viewer?.child?.pdfViewer?.pdfViewer?.currentPageNumber,
            activeView.viewer?.child?.pdfViewer?.currentPageNumber,
            activeView.viewer?.pdfViewer?.pdfViewer?.currentPageNumber,
            activeView.viewer?.pdfViewer?.currentPageNumber,
            activeView.child?.pdfViewer?.pdfViewer?.currentPageNumber,
            activeView.child?.pdfViewer?.currentPageNumber,
        ];
        for (const candidate of pageNumberCandidates) {
            if (typeof candidate === "number" && Number.isFinite(candidate)) {
                return String(candidate);
            }
        }
        this.throw("The current PDF page number is unavailable. This Obsidian version may use an unsupported PDF view structure.");
    }

    public getAvailabilityText(): string {
        return "<strong>Only available</strong> when a PDF file is open in the active pane.";
    }
}
