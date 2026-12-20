import { Link } from "react-router";

export default function NotFoundPage() {
    return (
        <div className="min-h-screen flex items-center justify-center p-6"> 
            <div className="text-center">
                <p className="text-5xl font-semibold text-brand mb-2">404</p>
                <p className="text-muted mb-6">This page doesn't exist.</p>
                <Link to="/dashboard" className="btn-primary">Back to dashboard</Link>
            </div>
        </div>
    )
}