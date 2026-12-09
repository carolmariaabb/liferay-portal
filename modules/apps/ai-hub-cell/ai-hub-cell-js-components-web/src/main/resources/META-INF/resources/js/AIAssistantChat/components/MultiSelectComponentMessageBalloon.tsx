/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton from '@clayui/button';
import ClayForm, {ClayCheckbox} from '@clayui/form';
import ClayIcon from '@clayui/icon';
import ClayMultiSelect from '@clayui/multi-select';
import React, {useId, useState} from 'react';

import {AIAssistantActionOutcome, requestActionOutcome} from '../api';
import {AgentComponent} from '../types';
import AIAssistantMessageBalloonIcon from './AIAssistantMessageBalloonIcon';

import '../chat.scss';

export interface MultiSelectComponentMessageBalloonProps {
	component: AgentComponent;
	getContext?: () => Record<string, unknown>;
	onAction?: (outcome: AIAssistantActionOutcome) => void;
	setIsGenerating: React.Dispatch<React.SetStateAction<boolean>>;
}

const MultiSelectComponentMessageBalloon: React.FC<
	MultiSelectComponentMessageBalloonProps
> = ({component, getContext, onAction, setIsGenerating}) => {
	const [selectedIndexes, setSelectedIndexes] = useState<string[]>(() =>
		component.options.flatMap((option, index) =>
			option.selected ? [String(index)] : []
		)
	);
	const [submitted, setSubmitted] = useState(false);
	const [value, setValue] = useState('');

	const titleId = useId();

	async function handleSubmit() {
		const context: Record<string, string[]> = {};

		for (const option of component.options) {
			for (const key of Object.keys(
				(option.action['http-request'].body?.context ?? {}) as Record<
					string,
					unknown
				>
			)) {
				context[key] = [];
			}
		}

		for (const index of selectedIndexes) {
			const optionContext = (component.options[Number(index)].action[
				'http-request'
			].body?.context ?? {}) as Record<string, unknown>;

			for (const [key, value] of Object.entries(optionContext)) {
				context[key].push(String(value));
			}
		}

		const {body, ...httpRequest} =
			component.options[0].action['http-request'];

		setSubmitted(true);

		setIsGenerating(true);

		const outcome = await requestActionOutcome({
			...httpRequest,
			body: {
				...body,
				context: {
					...Object.fromEntries(
						Object.entries(context).map(([key, values]) => [
							key,
							JSON.stringify(values),
						])
					),
					...getContext?.(),
				},
			},
		});

		if (!outcome.success) {
			setIsGenerating(false);

			setSubmitted(false);
		}

		onAction?.(outcome);
	}

	return (
		<>
			<div className="ai-assistant-chat__ai-assistant-message-balloon ai-assistant-chat__content-generation-balloon">
				<div className="ai-assistant-chat__content-generation-balloon-header">
					<AIAssistantMessageBalloonIcon />

					<span
						className="ai-assistant-chat__content-generation-balloon-title"
						id={titleId}
					>
						{component.title}
					</span>
				</div>

				<div className="ai-assistant-chat__content-generation-balloon-form">
					{component.displayStyle === 'checkbox' ? (
						<ClayForm.Group className="mb-0">
							{component.options.map((option, index) => (
								<ClayCheckbox
									aria-labelledby={titleId}
									checked={selectedIndexes.includes(
										String(index)
									)}
									disabled={submitted}
									key={index}
									label={option.label}
									onChange={() =>
										setSelectedIndexes((previous) =>
											previous.includes(String(index))
												? previous.filter(
														(value) =>
															value !==
															String(index)
													)
												: [...previous, String(index)]
										)
									}
								/>
							))}
						</ClayForm.Group>
					) : (
						<ClayForm.Group className="ai-assistant-chat__multi-select mb-0">
							<ClayMultiSelect
								aria-labelledby={titleId}
								disabled={submitted}
								items={selectedIndexes.map((index) => ({
									label: component.options[Number(index)]
										.label,
									value: index,
								}))}
								onChange={setValue}
								onItemsChange={(items) =>
									setSelectedIndexes(
										items.map((item) => item.value)
									)
								}
								placeholder={component.placeholder}
								sourceItems={component.options.map(
									(option, index) => ({
										label: option.label,
										value: String(index),
									})
								)}
								spritemap={Liferay.Icons.spritemap}
								value={value}
							>
								{(item) => {
									const {icon} =
										component.options[Number(item.value)];

									return (
										<ClayMultiSelect.Item
											key={item.value}
											onClick={(event) => {
												event.preventDefault();

												setSelectedIndexes(
													(previous) =>
														previous.includes(
															item.value
														)
															? previous.filter(
																	(index) =>
																		index !==
																		item.value
																)
															: [
																	...previous,
																	item.value,
																]
												);

												setValue('');
											}}
											style={{cursor: 'pointer'}}
											textValue={item.label}
										>
											{icon && (
												<ClayIcon
													className="ai-assistant-chat__option-icon"
													spritemap={
														Liferay.Icons.spritemap
													}
													symbol={icon.toLowerCase()}
												/>
											)}

											{item.label}
										</ClayMultiSelect.Item>
									);
								}}
							</ClayMultiSelect>
						</ClayForm.Group>
					)}
				</div>
			</div>

			{(component.displayStyle === 'checkbox' ||
				!!selectedIndexes.length) && (
				<div className="ai-assistant-chat__user-action">
					<ClayButton
						disabled={submitted}
						displayType="primary"
						onClick={handleSubmit}
						size="sm"
					>
						{component.submitLabel ??
							Liferay.Language.get('submit')}
					</ClayButton>
				</div>
			)}
		</>
	);
};

export default MultiSelectComponentMessageBalloon;
