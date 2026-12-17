/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ApiHelper from '../services/ApiHelper';
import StructureService from '../services/StructureService';
import {ISearchAssetObjectEntry} from '../types/AssetType';
import {ObjectDefinition} from '../types/ObjectDefinition';

export interface ISelectedEntry {
	externalReferenceCode: string;
	objectDefinitionName: string;
	properties: Record<string, unknown>;
	scopeKey: string;
}

export default async function getSelectedEntries(
	items: ISearchAssetObjectEntry[]
): Promise<ISelectedEntry[]> {
	const objectDefinitions = new Map<string, ObjectDefinition>();

	await Promise.all(
		Array.from(
			new Set(
				items.map(
					({embedded}) =>
						embedded.systemProperties.objectDefinitionBrief
							?.externalReferenceCode as string
				)
			)
		).map(async (externalReferenceCode) => {
			const {data, error} = await StructureService.getStructure(
				externalReferenceCode
			);

			if (error !== null) {
				throw new Error(error);
			}

			objectDefinitions.set(externalReferenceCode, data);
		})
	);

	return Promise.all(
		items.map(async ({embedded}) => {
			const objectDefinition = objectDefinitions.get(
				embedded.systemProperties.objectDefinitionBrief
					?.externalReferenceCode as string
			) as ObjectDefinition;

			const {data, error} = await ApiHelper.get<Record<string, unknown>>(
				`${objectDefinition.restContextPath}/${embedded.id}`
			);

			if (error !== null) {
				throw new Error(error);
			}

			const properties: Record<string, unknown> = {};

			objectDefinition.objectFields?.forEach(({localized, name}) => {
				if (localized && data[`${name}_i18n`]) {
					properties[`${name}_i18n`] = data[`${name}_i18n`];
				}
			});

			return {
				externalReferenceCode: embedded.externalReferenceCode,
				objectDefinitionName: objectDefinition.name as string,
				properties,
				scopeKey: embedded.scopeKey,
			};
		})
	);
}
