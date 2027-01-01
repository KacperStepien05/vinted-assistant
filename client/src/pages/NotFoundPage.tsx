import { Link } from "react-router";
import { useTranslation } from "../i18n/useTranslation";

export default function NotFoundPage() {
    const { t } = useTranslation();
    return (
        <div className="min-h-screen flex items-center justify-center p-6"> 
            <div className="text-center">
                <p className="text-5xl font-semibold text-brand mb-2">404</p>
                <p className="text-muted mb-6">{t("notFound.text")}</p>
                <Link to="/dashboard" className="btn-primary">{t("notFound.back")}</Link>
            </div>
        </div>
    )
}