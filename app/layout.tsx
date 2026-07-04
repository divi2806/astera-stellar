import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
	title: "astera - Credit for Synthetic Real-World Assets",
	description:
		"astera lets users mint synthetic real-world assets, borrow USDC against them, and delegate bounded AI purchases through x402.",
};

const themeScript = `
(function () {
	try {
		var t = localStorage.getItem("astera-theme");
		if (!t) t = "light";
		if (t === "dark") document.documentElement.classList.add("dark");
	} catch (e) {}
})();
`;

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<script dangerouslySetInnerHTML={{ __html: themeScript }} />
			</head>
			<body>{children}</body>
		</html>
	);
}

