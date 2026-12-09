/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {EventSource} from 'eventsource';

export const CONTENT_CHANGED_EVENT = 'cms:aiAssistant:contentChanged';
export const CONTENT_TRANSLATED_EVENT = 'localizationSelect:autoTranslate';

const CONTENT_CHANGED_DELAY = 2000;

const SERVER_EVENTS: Record<string, (data?: string) => void> = {
	'Content Created': fireContentChanged,
	'Content Translated': fireContentTranslate,
	'Content Updated': fireContentChanged,
};

export function fireContentChanged(data?: string) {
	setTimeout(() => {
		Liferay.fire(CONTENT_CHANGED_EVENT, {data});
	}, CONTENT_CHANGED_DELAY);
}

function fireContentTranslate(data?: string) {
	try {
		const {
			results,
		}: {
			results: {
				fields?: Record<string, string>;
				targetLanguageId: string;
			}[];
		} = JSON.parse(JSON.parse(data as string).data);

		for (const result of results) {
			const fields: Record<string, string> = {};

			for (const [name, value] of Object.entries(result.fields ?? {})) {
				fields[name] = Liferay.Util.unescapeHTML(value);
			}

			if (!Object.keys(fields).length) {
				continue;
			}

			Liferay.fire(CONTENT_TRANSLATED_EVENT, {
				fields,
				languageId: result.targetLanguageId.replace('-', '_'),
			});
		}
	}
	catch {}
}

export function subscribeToServerEvents(eventSource: EventSource): () => void {
	const unsubscribes = Object.entries(SERVER_EVENTS).map(
		([serverEventName, fireEvent]) => {
			const listener = (event: MessageEvent) => fireEvent(event.data);

			eventSource.addEventListener(serverEventName, listener);

			return () =>
				eventSource.removeEventListener(serverEventName, listener);
		}
	);

	return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
}
