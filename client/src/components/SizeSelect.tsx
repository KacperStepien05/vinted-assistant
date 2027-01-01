import { getSizeGroups } from "../sizes";
import { useTranslation } from "../i18n/useTranslation";

type SizeSelectProps = {
	category: string;
	value: string;
	onChange: (size: string) => void;
};

export default function SizeSelect({ category, value, onChange }: SizeSelectProps) {
	const { t } = useTranslation();
	const groups = getSizeGroups(category);

	let isInList = false;
	for (const group of groups) {
		if (group.sizes.includes(value)) {
			isInList = true;
		}
	}
	const showCurrent = value !== "" && !isInList;

	return (
		<select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
			<option value="">{t("item.selectSize")}</option>

			{showCurrent && <option value={value}>{value} {t("item.currentSize")}</option>}

			{groups.map((group) => (
				<optgroup key={group.label} label={t(group.label)}>
					{group.sizes.map((s) => (
						<option key={s} value={s}>{s}</option>
					))}
				</optgroup>
			))}
		</select>
	);
}