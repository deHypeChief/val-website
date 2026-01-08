import { Outlet } from "react-router-dom";

export default function UserLayout() {
    return (
        <main className="bg-[#D80400] min-h-dvh ">
            <div className="bg-[url('/patternBG.png')] bg-repeat min-h-dvh bg-contain">
                <Outlet />
            </div>
        </main>
    )
}