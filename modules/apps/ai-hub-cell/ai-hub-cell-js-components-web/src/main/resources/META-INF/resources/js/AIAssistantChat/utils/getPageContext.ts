/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {AgentComponent, AgentComponentOption} from '../types';

const AUTO_TRANSLATABLE_TYPES = [
	{isHtml: false, type: 'text'},
	{isHtml: false, type: 'long-text'},
	{isHtml: true, type: 'html'},
];

function getInputs(languageId: string, type: string) {
	return Array.from(
		document.querySelectorAll<HTMLInputElement>(
			`[data-localizable="true"][data-field-type="${type}"] [type="hidden"][name$="_${languageId}"]`
		)
	);
}

function getLanguageId(option: AgentComponentOption) {
	const {selectedLanguageIds} = (option.action['http-request'].body
		?.context ?? {}) as Record<string, unknown>;

	return selectedLanguageIds ? String(selectedLanguageIds) : undefined;
}

export function getPageContext(
	component: AgentComponent,
	sourceLanguageId: string
) {
	const languageIds = component.options.flatMap((option) => {
		const languageId = getLanguageId(option);

		return languageId ? [languageId.replace('-', '_')] : [];
	});

	if (!languageIds.length) {
		return {};
	}

	const fields: Record<string, string> = {};
	const html: Record<string, boolean> = {};

	for (const {isHtml, type} of AUTO_TRANSLATABLE_TYPES) {
		for (const input of getInputs(sourceLanguageId, type)) {
			const name = input.name.replace(/_[a-z]{2}_[A-Z]{2}$/, '');

			fields[name] = input.value;
			html[name] = isHtml;
		}
	}

	const translatedLanguageIds = languageIds
		.filter((languageId) =>
			AUTO_TRANSLATABLE_TYPES.some(({type}) =>
				getInputs(languageId, type).some((input) =>
					Boolean(input.value)
				)
			)
		)
		.map((languageId) => languageId.replace('_', '-'));

	return {
		fields: JSON.stringify(fields),
		html: JSON.stringify(html),
		sourceLanguageId,
		translatedLanguageIds: JSON.stringify(translatedLanguageIds),
	};
}
