/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {openToast} from 'frontend-js-components-web';

import {IBulkActionFDSData} from '../../../common/types/BulkActionTask';
import getSelectedEntries from '../../../common/utils/getSelectedEntries';

const MAX_SELECTED_ENTRIES = 20;

export default async function bulkAIAction({
	aiMessage,
	selectedData,
}: {
	aiMessage: string;
	selectedData: IBulkActionFDSData;
}) {
	if (
		selectedData.selectAll ||
		!selectedData.items?.length ||
		selectedData.items.length > MAX_SELECTED_ENTRIES
	) {
		openToast({
			message: Liferay.Util.sub(
				Liferay.Language.get(
					'this-action-supports-up-to-x-selected-items'
				),
				MAX_SELECTED_ENTRIES
			),
			type: 'warning',
		});

		return;
	}

	try {
		const entries = await getSelectedEntries(selectedData.items);

		Liferay.fire('openAIAssistantChat', {
			context: {bulk: true, entries: JSON.stringify(entries)},
			message: aiMessage,
		});
	}
	catch {
		openToast({
			message: Liferay.Language.get('an-unexpected-error-occurred'),
			type: 'danger',
		});
	}
}
