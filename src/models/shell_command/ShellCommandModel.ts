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

import {Model, ParentModelOneToManyIdRelation} from "../Model";
import {Setting} from "obsidian";
import {SC_MainSettings} from "../../settings/SC_MainSettings";
import {ShellCommandConfiguration, newShellCommandConfiguration} from "../../settings/ShellCommandConfiguration";
import {TShellCommand, TShellCommandMap} from "../../TShellCommand";
import {getIDGenerator} from "../../IDGenerator";
import {debugLog} from "../../Debug";

/**
 * Model/Instance integration for shell commands (#361). This mirrors the model system used by prompts, custom variables,
 * custom shells and output wrappers, while keeping the existing TShellCommand API intact for backwards compatibility.
 */
export class ShellCommandModel extends Model {

    public static getSingularName(): string {
        return "Shell command";
    }

    protected defineParentConfigurationRelation(shellCommand: TShellCommand): ParentModelOneToManyIdRelation {
        return {
            type: "one-to-many-id",
            key: "shell_commands",
            id: shellCommand.getId(),
        };
    }

    public loadInstances(parentConfiguration: SC_MainSettings): TShellCommandMap {
        debugLog("ShellCommandModel: Loading TShellCommand instances.");
        const shellCommands = new TShellCommandMap();
        for (const shellCommandConfiguration of parentConfiguration.shell_commands) {
            shellCommands.set(
                shellCommandConfiguration.id,
                new TShellCommand(this.plugin, shellCommandConfiguration),
            );
        }
        return shellCommands;
    }

    public newInstance(parentConfiguration: SC_MainSettings): TShellCommand {
        debugLog("ShellCommandModel: Creating a new TShellCommand instance.");
        const shellCommandConfiguration = this.getDefaultConfiguration();
        parentConfiguration.shell_commands.push(shellCommandConfiguration);
        return new TShellCommand(this.plugin, shellCommandConfiguration);
    }

    public validateValue(shellCommand: TShellCommand, field: string, value: unknown): Promise<void> {
        // Shell command configuration edits are currently saved directly by the settings UI without a central validator.
        return Promise.resolve();
    }

    protected _createSettingFields(shellCommand: TShellCommand, containerElement: HTMLElement): Setting {
        throw new Error("ShellCommandModel._createSettingFields(): Shell command settings are rendered by SC_MainSettingsTab.");
    }

    public getDefaultConfiguration(): ShellCommandConfiguration {
        return newShellCommandConfiguration(getIDGenerator().generateID());
    }
}
